import "server-only";

import { sql } from "./db";

export type OrderCustomer = { id: string; email: string };
export type Delivery = { name: string; address: string; postalCode: string; city: string };

export class OrderError extends Error {}

export class UnresolvedStripeReservationError extends OrderError {
  constructor(public readonly productIds: string[]) {
    super("En produkt är tillfälligt reserverad. Försök igen om en stund.");
  }
}
export type OrderCreationResult = {
  orderId: string;
  customerId: string;
  customerEmail: string;
  customerName: string;
  totalAmount: string;
  items: Array<{
    productName: string;
    quantity: number;
    unitPrice: string;
  }>;
  deliveryAddress: string;
  postalCode: string;
  city: string;
};

type Product = { id: string; name: string; price: string; stock: number; is_active: boolean };

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Callers must obtain the customer from the server-verified Supabase session.
export async function createOrder(customer: OrderCustomer, orderId: string, delivery: Delivery, items: unknown) {
  return persistOrder(customer, orderId, delivery, items, "deduct");
}

export async function createPendingOrder(customer: OrderCustomer, orderId: string, delivery: Delivery, items: unknown) {
  return persistOrder(customer, orderId, delivery, items, "reserve");
}

async function persistOrder(
  customer: OrderCustomer,
  orderId: string,
  delivery: Delivery,
  items: unknown,
  inventory: "deduct" | "reserve",
) {
  if (typeof orderId !== "string" || !uuid.test(orderId) || !Array.isArray(items) || items.length === 0 || items.length > 100) {
export async function createOrder(customer: OrderCustomer, orderId: string, delivery: Delivery, items: unknown): Promise<OrderCreationResult> {
  if (!uuid.test(orderId) || !Array.isArray(items) || items.length === 0 || items.length > 100) {
    throw new OrderError("Varukorgen är tom eller ogiltig.");
  }

  const fields = [delivery?.name, delivery?.address, delivery?.postalCode, delivery?.city];
  if (fields.some((value) => typeof value !== "string" || !value.trim() || value.length > 200)) {
    throw new OrderError("Kontrollera leveransuppgifterna.");
  }

  if (!customer.email) throw new OrderError("Ditt konto saknar en e-postadress.");

  const quantities = new Map<string, number>();
  for (const item of items) {
    if (!item || typeof item.id !== "string" || !uuid.test(item.id) ||
        !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 2147483647) {
      throw new OrderError("Varukorgen innehåller en ogiltig produkt eller mängd.");
    }
    const id = item.id.toLowerCase();
    const quantity = (quantities.get(id) ?? 0) + item.quantity;
    if (quantity > 2147483647) throw new OrderError("Antalet är för stort.");
    quantities.set(id, quantity);
  }

  return sql.begin("isolation level read committed", async (transaction) => {
    // The profile lock serializes submissions by the same customer, including retries.
    const [profile] = await transaction`
      SELECT id FROM public.profiles WHERE id = ${customer.id} FOR UPDATE
    `;
    if (!profile) throw new OrderError("Kundprofilen saknas.");

    const [existing] = await transaction<{ id: string }[]>`
      SELECT id FROM public.orders WHERE id = ${orderId} AND user_id = ${customer.id}
    `;
    // Keep the Etapp 1 checkout usable before the migration is deployed.
    const [schema] = await transaction<{ installed: boolean }[]>`
      SELECT to_regclass('public.stock_reservations') IS NOT NULL AS installed
    `;
    if (inventory === "reserve" && !schema.installed) {
      throw new Error("Stock reservations migration is required.");
    }
    if (existing) {
      const [reservation] = schema.installed
        ? await transaction<{ active: boolean }[]>`
            SELECT bool_and(status = 'reserved' AND expires_at > clock_timestamp()) AS active
            FROM public.stock_reservations WHERE order_id = ${existing.id}
            HAVING count(*) > 0
          `
        : [];
      if (inventory === "reserve" ? !reservation?.active : reservation) {
        throw new OrderError("Starta en ny beställning för att fortsätta.");
      }
      return existing.id;
    }


    if (inventory === "reserve") {
      const [active] = await transaction`
        SELECT id FROM public.orders
        WHERE user_id = ${customer.id} AND status = 'pending'
          AND to_jsonb(orders)->>'stripe_checkout_session_id' IS NOT NULL
          AND EXISTS (
            SELECT 1 FROM public.stock_reservations
            WHERE order_id = orders.id AND status = 'reserved' AND expires_at > statement_timestamp()
          )
        LIMIT 1
      `;
      if (active) throw new OrderError("Slutför eller avbryt din pågående betalning innan du startar en ny order.");
    if (existing) {
      // For duplicate requests, fetch the full order data to maintain consistent return type
      const [order] = await transaction<{
        id: string;
        customer_name: string;
        email: string;
        total_amount: string;
        delivery_address: string;
        postal_code: string;
        city: string;
      }[]>`
        SELECT id, customer_name, email, total_amount::text, delivery_address, postal_code, city
        FROM public.orders WHERE id = ${orderId}
      `;
      
      const items = await transaction<{
        product_name: string;
        unit_price: string;
        quantity: number;
      }[]>`
        SELECT product_name, unit_price::text, quantity FROM public.order_items WHERE order_id = ${orderId}
      `;

      return {
        orderId: order.id,
        customerId: customer.id,
        customerEmail: order.email,
        customerName: order.customer_name,
        totalAmount: order.total_amount,
        items: items.map((item) => ({
          productName: item.product_name,
          quantity: item.quantity,
          unitPrice: item.unit_price,
        })),
        deliveryAddress: order.delivery_address,
        postalCode: order.postal_code,
        city: order.city,
      };
    }

    const products = await transaction<Product[]>`
      SELECT id, name, price::text, stock, is_active FROM public.products
      WHERE id = ANY(${[...quantities.keys()]}::uuid[])
      ORDER BY id FOR UPDATE
    `;
    if (products.length !== quantities.size) throw new OrderError("En produkt finns inte längre.");

    // Use a separate statement after acquiring the product locks so a waiting
    // transaction sees reservations committed by the previous lock holder.
    const reserved = schema.installed
      ? await transaction<{ product_id: string; quantity: string; unresolved_quantity: string }[]>`
          SELECT product_id,
                 coalesce(sum(quantity) FILTER (WHERE expires_at > statement_timestamp()), 0)::text AS quantity,
                 coalesce(sum(quantity) FILTER (WHERE expires_at <= statement_timestamp() AND EXISTS (
                   SELECT 1 FROM public.orders AS pending_order
                   WHERE pending_order.id = stock_reservations.order_id
                     AND pending_order.status = 'pending'
                     AND to_jsonb(pending_order)->>'stripe_checkout_session_id' IS NOT NULL
                 )), 0)::text AS unresolved_quantity
          FROM public.stock_reservations
          WHERE product_id = ANY(${[...quantities.keys()]}::uuid[])
            AND status = 'reserved'
          GROUP BY product_id
        `
      : [];
    const reservationsByProduct = new Map(
      reserved.map((reservation) => [reservation.product_id, reservation] as const),
    );
    let cents = 0;
    for (const product of products) {
      const quantity = quantities.get(product.id)!;
      const reservation = reservationsByProduct.get(product.id);
      const available = product.stock - Number(reservation?.quantity ?? 0);
      if (!product.is_active || available < quantity) {
        throw new OrderError(`${product.name} finns inte i önskat antal.`);
      }
      // Protect only the quantities that a delayed Stripe payment might consume.
      if (available - Number(reservation?.unresolved_quantity ?? 0) < quantity) {
        throw new UnresolvedStripeReservationError([...quantities.keys()]);
      }
      cents += Number(product.price.replace(".", "")) * quantity;
      if (!Number.isSafeInteger(cents) || cents > 9999999999) {
        throw new OrderError("Ordersumman är för stor.");
      }
    }

    await transaction`
      INSERT INTO public.orders
        (id, user_id, customer_name, email, total_amount, delivery_address, postal_code, city)
      VALUES
        (${orderId}, ${customer.id}, ${delivery.name.trim()}, ${customer.email},
         ${(cents / 100).toFixed(2)}, ${delivery.address.trim()}, ${delivery.postalCode.trim()},
         ${delivery.city.trim()})
    `;

    for (const product of products) {
      const quantity = quantities.get(product.id)!;
      await transaction`
        INSERT INTO public.order_items (order_id, product_id, product_name, unit_price, quantity)
        VALUES (${orderId}, ${product.id}, ${product.name}, ${product.price}, ${quantity})
      `;
      if (inventory === "deduct") {
        await transaction`
          UPDATE public.products SET stock = stock - ${quantity} WHERE id = ${product.id}
        `;
      }
    }

    if (inventory === "reserve") {
      await transaction`
        INSERT INTO public.stock_reservations
          (order_id, product_id, quantity, created_at, expires_at)
        SELECT order_id, product_id, quantity, statement_timestamp(),
               statement_timestamp() + INTERVAL '30 minutes'
        FROM public.order_items WHERE order_id = ${orderId}
      `;
    }

    // Build the order items array for the return value
    const orderItems = products.map((product) => ({
      productName: product.name,
      quantity: quantities.get(product.id)!,
      unitPrice: product.price,
    }));

    return {
      orderId,
      customerId: customer.id,
      customerEmail: customer.email,
      customerName: delivery.name.trim(),
      totalAmount: (cents / 100).toFixed(2),
      items: orderItems,
      deliveryAddress: delivery.address.trim(),
      postalCode: delivery.postalCode.trim(),
      city: delivery.city.trim(),
    };
  });
}

export async function getOrderHistory(customer: OrderCustomer) {
  return sql<{
    id: string;
    created_at: Date;
    status: string;
    total_amount: string;
    items: { product_name: string; unit_price: string; quantity: number }[];
  }[]>`
    SELECT orders.id, orders.created_at, orders.status, orders.total_amount::text,
      jsonb_agg(jsonb_build_object(
        'product_name', items.product_name,
        'unit_price', items.unit_price::text,
        'quantity', items.quantity
      ) ORDER BY items.product_name, items.id) AS items
    FROM public.orders AS orders
    JOIN public.order_items AS items ON items.order_id = orders.id
    WHERE orders.user_id = ${customer.id}
    GROUP BY orders.id
    ORDER BY orders.created_at DESC, orders.id
  `;
}


export async function confirmStripePayment(payment: {
  orderId: string;
  sessionId: string;
  amountOre: number;
}) {
  if (!uuid.test(payment.orderId)) return false;

  return sql.begin("isolation level read committed", async (transaction) => {
    const [order] = await transaction<{ status: string; total_amount: string }[]>`
      SELECT status, total_amount::text
      FROM public.orders
      WHERE id = ${payment.orderId} AND stripe_checkout_session_id = ${payment.sessionId}
      FOR UPDATE
    `;
    if (!order || order.status === "paid") return false;
    if (order.status !== "pending" || Number(order.total_amount.replace(".", "")) !== payment.amountOre) {
      throw new Error("Stripe payment does not match the pending order.");
    }

    // Use the same product lock order as reservation creation and session setup.
    const products = await transaction`
      SELECT product.id
      FROM public.products AS product
      JOIN public.order_items AS item ON item.product_id = product.id
      WHERE item.order_id = ${payment.orderId}
      ORDER BY product.id FOR UPDATE OF product
    `;
    if (!products.length) throw new Error("The Stripe order contains no products.");

    // A verified payment can arrive after expires_at. The checkout guard
    // prevents another customer from using that stock before this transaction.
    const consumed = await transaction`
      UPDATE public.stock_reservations AS reservation
      SET status = 'consumed'
      FROM public.order_items AS item
      WHERE reservation.order_id = ${payment.orderId}
        AND reservation.status = 'reserved'
        AND item.order_id = reservation.order_id
        AND item.product_id = reservation.product_id
        AND item.quantity = reservation.quantity
      RETURNING reservation.id
    `;
    if (consumed.length !== products.length) throw new Error("Stripe order reservations do not match its items.");

    const deducted = await transaction`
      UPDATE public.products AS product
      SET stock = product.stock - reservation.quantity
      FROM public.stock_reservations AS reservation
      WHERE reservation.order_id = ${payment.orderId}
        AND reservation.product_id = product.id
        AND reservation.status = 'consumed'
        AND product.stock >= reservation.quantity
      RETURNING product.id
    `;
    if (deducted.length !== products.length) throw new Error("Insufficient stock to fulfil the Stripe payment.");

    await transaction`
      UPDATE public.orders SET status = 'paid'
      WHERE id = ${payment.orderId} AND status = 'pending'
    `;
    return true;
  });
}


export async function releaseExpiredStripeOrder(orderId: string, sessionId: string) {
  if (!uuid.test(orderId)) return false;

  return sql.begin("isolation level read committed", async (transaction) => {
    // The conditional update takes the same order lock as payment confirmation.
    const [order] = await transaction`
      UPDATE public.orders SET status = 'cancelled'
      WHERE id = ${orderId} AND stripe_checkout_session_id = ${sessionId} AND status = 'pending'
      RETURNING id
    `;
    if (!order) return false;

    await transaction`
      UPDATE public.stock_reservations SET status = 'released'
      WHERE order_id = ${orderId} AND status = 'reserved'
    `;
    return true;
  });
}

export async function getOwnedStripeOrder(userId: string, orderId: string) {
  if (typeof orderId !== "string" || !uuid.test(orderId)) return null;

  const [order] = await sql<{
    id: string;
    status: string;
    stripe_checkout_session_id: string;
  }[]>`
    SELECT id, status, stripe_checkout_session_id
    FROM public.orders
    WHERE id = ${orderId} AND user_id = ${userId} AND stripe_checkout_session_id IS NOT NULL
  `;
  return order ?? null;
}


export async function getPaidStripeOrderItems(userId: string, orderId: string) {
  return sql<{ id: string; quantity: number }[]>`
    SELECT item.product_id AS id, item.quantity
    FROM public.order_items AS item
    JOIN public.orders AS orders ON orders.id = item.order_id
    WHERE orders.id = ${orderId} AND orders.user_id = ${userId}
      AND orders.status = 'paid' AND orders.stripe_checkout_session_id IS NOT NULL
  `;
}


export async function listActiveStripeOrders(userId: string) {
  const [schema] = await sql<{ installed: boolean }[]>`
    SELECT to_regclass('public.stock_reservations') IS NOT NULL AS installed
  `;
  if (!schema.installed) return [];

  return sql<{ id: string; created_at: Date; total_amount: string }[]>`
    SELECT id, created_at, total_amount::text
    FROM public.orders
    WHERE user_id = ${userId} AND status = 'pending'
      AND to_jsonb(orders)->>'stripe_checkout_session_id' IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM public.stock_reservations
        WHERE order_id = orders.id AND status = 'reserved' AND expires_at > statement_timestamp()
      )
    ORDER BY created_at DESC, id
  `;
}


export async function listExpiredUnresolvedStripeOrders(productIds: string[]) {
  return sql<{ id: string; stripe_checkout_session_id: string }[]>`
    SELECT orders.id, orders.stripe_checkout_session_id
    FROM public.orders
    WHERE orders.status = 'pending' AND orders.stripe_checkout_session_id IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM public.stock_reservations
        WHERE order_id = orders.id AND product_id = ANY(${productIds}::uuid[])
          AND status = 'reserved' AND expires_at <= statement_timestamp()
      )
    ORDER BY orders.created_at, orders.id
    LIMIT 8
  `;
}


export async function listExpiredStripeOrdersForCustomer(userId: string, orderId?: string) {
  const [schema] = await sql<{ installed: boolean }[]>`
    SELECT to_regclass('public.stock_reservations') IS NOT NULL AS installed
  `;
  if (!schema.installed) return [];

  // A provisional order can be abandoned before a session ID was saved.
  // Such orders never returned a payment URL. Older Etapp 1 orders do not
  // have reservation rows and are excluded.
  await sql`
    WITH cancelled AS (
      UPDATE public.orders AS orders SET status = 'cancelled'
      WHERE orders.user_id = ${userId} AND orders.status = 'pending'
        AND (${orderId ?? null}::uuid IS NULL OR orders.id = ${orderId ?? null}::uuid)
        AND to_jsonb(orders)->>'stripe_checkout_session_id' IS NULL
        AND EXISTS (
          SELECT 1 FROM public.stock_reservations
          WHERE order_id = orders.id AND status = 'reserved'
        )
        AND NOT EXISTS (
          SELECT 1 FROM public.stock_reservations
          WHERE order_id = orders.id AND status = 'reserved' AND expires_at > statement_timestamp()
        )
      RETURNING orders.id
    )
    UPDATE public.stock_reservations AS reservation SET status = 'released'
    FROM cancelled
    WHERE reservation.order_id = cancelled.id AND reservation.status = 'reserved'
  `;

  return sql<{ id: string; stripe_checkout_session_id: string }[]>`
    SELECT orders.id, to_jsonb(orders)->>'stripe_checkout_session_id' AS stripe_checkout_session_id
    FROM public.orders
    WHERE orders.user_id = ${userId} AND orders.status = 'pending'
      AND (${orderId ?? null}::uuid IS NULL OR orders.id = ${orderId ?? null}::uuid)
      AND to_jsonb(orders)->>'stripe_checkout_session_id' IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM public.stock_reservations
        WHERE order_id = orders.id AND status = 'reserved' AND expires_at <= statement_timestamp()
      )
    ORDER BY orders.created_at, orders.id
    LIMIT 8
  `;
}
