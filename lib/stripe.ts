import "server-only";

import Stripe from "stripe";
import { sql } from "./db";
import { getOwnedStripeOrder, OrderError } from "./orders";
import { getVerifiedUser } from "./profile";

type PendingOrder = {
  id: string;
  email: string;
  total_amount: string;
  stripe_checkout_session_id: string | null;
};

type OrderLine = {
  product_name: string;
  unit_price: string;
  quantity: number;
};

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function toOre(amount: string) {
  return Number(amount.replace(".", ""));
}

export class CheckoutSessionRejected extends OrderError {}

export async function createCheckoutSession(orderId: string) {
  const customer = await getVerifiedUser();
  if (!customer) throw new OrderError("Logga in för att betala din beställning.");
  if (typeof orderId !== "string" || !uuid.test(orderId)) {
    throw new OrderError("Beställningen kunde inte hittas.");
  }

  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || !/^(sk|rk)_test_/.test(key)) throw new Error("A Stripe test key is required.");

  const paymentConfiguration = process.env.STRIPE_PAYMENT_METHOD_CONFIGURATION_ID;
  if (!paymentConfiguration?.startsWith("pmc_")) throw new Error("A Stripe card-only configuration is required.");

  const appUrl = new URL(process.env.APP_URL ?? "");
  if (!["http:", "https:"].includes(appUrl.protocol) || appUrl.username || appUrl.password) {
    throw new Error("APP_URL must be an HTTP(S) URL.");
  }

  const stripe = new Stripe(key, { timeout: 5000, maxNetworkRetries: 1 });
  const result = await sql.begin("isolation level read committed", async (transaction) => {
    // Serialize attempts for this order, including cleanup and reuse of its session.
    const [order] = await transaction<PendingOrder[]>`
      SELECT id, email, total_amount::text, stripe_checkout_session_id
      FROM public.orders
      WHERE id = ${orderId} AND user_id = ${customer.userId} AND status = 'pending'
      FOR UPDATE
    `;
    if (!order) throw new OrderError("Beställningen kunde inte hittas eller är inte längre väntande.");

    const items = await transaction<OrderLine[]>`
      SELECT product_name, unit_price::text, quantity
      FROM public.order_items WHERE order_id = ${order.id}
      ORDER BY product_id
    `;

    const [reservation] = await transaction<{ requested_expiry: number }[]>`
      SELECT floor(extract(epoch FROM min(created_at) + INTERVAL '32 minutes'))::double precision AS requested_expiry
      FROM public.stock_reservations
      WHERE order_id = ${order.id}
      HAVING count(*) = ${items.length}
        AND bool_and(status = 'reserved' AND expires_at > statement_timestamp())
    `;
    if (!items.length || !reservation) throw new OrderError("Lagerreservationen är inte längre aktiv.");

    const total = toOre(order.total_amount);
    const lineTotal = items.reduce((sum, item) => sum + toOre(item.unit_price) * item.quantity, 0);
    if (!Number.isSafeInteger(total) || total <= 0 || total !== lineTotal) {
      throw new OrderError("Beställningens belopp kunde inte verifieras.");
    }

    let session: Stripe.Checkout.Session;
    if (order.stripe_checkout_session_id) {
      session = await stripe.checkout.sessions.retrieve(order.stripe_checkout_session_id);
    } else {
      const successUrl = new URL("/checkout/return", appUrl);
      successUrl.searchParams.set("order", order.id);

      const cancelUrl = new URL("/checkout/cancel", appUrl);
      cancelUrl.searchParams.set("order", order.id);

      try {
        session = await stripe.checkout.sessions.create({
          mode: "payment",
          ui_mode: "hosted_page",
          payment_method_configuration: paymentConfiguration,
          customer_email: order.email,
          metadata: { order_id: order.id },
          client_reference_id: order.id,
          success_url: successUrl.toString(),
          cancel_url: cancelUrl.toString(),
          // Stable across retries, with room for Stripe's 30 minute minimum.
          expires_at: reservation.requested_expiry,
          line_items: items.map((item) => ({
            price_data: {
              currency: "sek",
              product_data: { name: item.product_name },
              unit_amount: toOre(item.unit_price),
            },
            quantity: item.quantity,
          })),
        }, { idempotencyKey: `checkout-session:${order.id}` });
      } catch (error) {
        // Connection errors, conflicts and server errors can leave a session in Stripe.
        // Leave the order untouched so the same idempotent request can recover it.
        if (!(error instanceof Stripe.errors.StripeInvalidRequestError) || error.statusCode !== 400) {
          throw error;
        }
        await transaction`
          UPDATE public.stock_reservations SET status = 'released'
          WHERE order_id = ${order.id} AND status = 'reserved'
        `;
        await transaction`
          UPDATE public.orders SET status = 'cancelled'
          WHERE id = ${order.id} AND status = 'pending' AND stripe_checkout_session_id IS NULL
        `;
        return { rejected: true } as const;
      }
    }

    if (!session.url || session.livemode || session.status !== "open" ||
        session.mode !== "payment" || session.metadata?.order_id !== order.id ||
        session.currency !== "sek" || session.amount_total !== total ||
        session.payment_method_types?.join(",") !== "card") {
      throw new OrderError("Betalningssessionen kunde inte verifieras.");
    }
    const hostedUrl = new URL(session.url);
    if (hostedUrl.origin !== "https://checkout.stripe.com") {
      throw new OrderError("Betalningsadressen kunde inte verifieras.");
    }

    // Coordinate extension with inventory writers. If the provisional hold expired
    // while Stripe replied, the session URL must not be handed to the buyer.
    await transaction`
      SELECT product.id FROM public.products AS product
      JOIN public.stock_reservations AS reservation ON reservation.product_id = product.id
      WHERE reservation.order_id = ${order.id}
      ORDER BY product.id FOR UPDATE OF product
    `;
    const synchronized = await transaction`
      UPDATE public.stock_reservations
      SET expires_at = to_timestamp(${session.expires_at})
      WHERE order_id = ${order.id} AND status = 'reserved'
        AND expires_at > statement_timestamp()
        AND to_timestamp(${session.expires_at}) > statement_timestamp()
      RETURNING id
    `;
    if (synchronized.length !== items.length) {
      throw new OrderError("Lagerreservationen har gått ut. Starta en ny beställning.");
    }

    await transaction`
      UPDATE public.orders SET stripe_checkout_session_id = ${session.id}
      WHERE id = ${order.id} AND status = 'pending'
    `;
    return { sessionId: session.id, url: hostedUrl.href };
  });

  if ("rejected" in result) throw new CheckoutSessionRejected("Stripe avvisade betalningssessionen. Starta en ny beställning.");
  return result;
}


export async function expireOwnedCheckoutSession(orderId: string) {
  const user = await getVerifiedUser();
  if (!user) throw new OrderError("Logga in igen för att avbryta betalningen.");
  const order = await getOwnedStripeOrder(user.userId, orderId);
  if (!order || order.status === "paid") throw new OrderError("Betalningen kan inte avbrytas.");
  if (order.status === "cancelled") return;

  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || !/^(sk|rk)_test_/.test(key)) throw new Error("A Stripe test key is required.");

  const stripe = new Stripe(key, { timeout: 5000, maxNetworkRetries: 1 });
  const session = await stripe.checkout.sessions.retrieve(order.stripe_checkout_session_id);
  if (session.livemode || session.metadata?.order_id !== order.id || session.payment_status !== "unpaid") {
    throw new OrderError("Betalningen kan inte avbrytas.");
  }
  if (session.status === "open") {
    await stripe.checkout.sessions.expire(session.id);
  } else if (session.status !== "expired") {
    throw new OrderError("Betalningen kan inte avbrytas.");
  }
  // Release stock only when the verified expiry webhook arrives.
}
