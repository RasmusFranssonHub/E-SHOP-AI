import Stripe from "stripe";
import { confirmStripePayment, releaseExpiredStripeOrder } from "../../../../lib/orders";

import { publishPaidOrder } from "../../../../lib/paid-order-integrations";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("Missing Stripe signature.", { status: 400 });

  const key = process.env.STRIPE_SECRET_KEY;
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!key || !/^(sk|rk)_test_/.test(key) || !secret?.startsWith("whsec_")) {
    console.error("Stripe test webhook configuration is missing or invalid.");
    return new Response("Webhook unavailable.", { status: 500 });
  }

  let event: Stripe.Event;
  try {
    const stripe = new Stripe(key);
    event = stripe.webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return new Response("Invalid Stripe signature or payload.", { status: 400 });
  }

  if (event.livemode) return new Response("Only Stripe test events are accepted.", { status: 400 });
  if (event.type === "checkout.session.expired") {
    const session = event.data.object;
    const orderId = session.metadata?.order_id;
    if (!session.livemode && session.mode === "payment" && session.status === "expired" &&
        session.payment_status === "unpaid" && orderId) {
      try {
        await releaseExpiredStripeOrder(orderId, session.id);
      } catch {
        console.error("Could not release expired Stripe order.", event.id);
        return new Response("Expiry processing failed.", { status: 500 });
      }
    }
    return new Response(null, { status: 200 });
  }

  if (event.type !== "checkout.session.completed") return new Response(null, { status: 200 });

  const session = event.data.object;
  const orderId = session.metadata?.order_id;
  if (session.livemode || session.mode !== "payment" || session.status !== "complete" ||
      session.payment_status !== "paid" || session.currency !== "sek" ||
      !session.amount_total || !Number.isSafeInteger(session.amount_total) ||
      session.amount_total < 1 || !orderId) {
    return new Response(null, { status: 200 });
  }

  let newlyPaid: boolean;
  try {
    newlyPaid = await confirmStripePayment({ orderId, sessionId: session.id, amountOre: session.amount_total });
  } catch (error) {
    console.error("Stripe payment could not be applied.", event.id, error instanceof Error ? error.message : "Unknown error");
    return new Response("Payment processing failed.", { status: 500 });
  }

  if (newlyPaid) {
    try {
      await publishPaidOrder(orderId);
    } catch (error) {
      console.error("Could not run paid order integrations.", orderId, error instanceof Error ? error.name : "UnknownError");
    }
  }
  return new Response(null, { status: 200 });
}