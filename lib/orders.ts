import "server-only";

import { sql } from "./db";

export type OrderCustomer = { id: string; email: string };
export type Delivery = { name: string; address: string; postalCode: string; city: string };

export class OrderError extends Error {}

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

    const products = await transaction<Product[]>`
      SELECT id, name, price::text, stock, is_active FROM public.products
      WHERE id = ANY(${[...quantities.keys()]}::uuid[])
      ORDER BY id FOR UPDATE
    `;
    if (products.length !== quantities.size) throw new OrderError("En produkt finns inte längre.");

    // Use a separate statement after acquiring the product locks so a waiting
    // transaction sees reservations committed by the previous lock holder.
    const reserved = schema.installed
      ? await transaction<{ product_id: string; quantity: string }[]>`
          SELECT product_id, sum(quantity)::text AS quantity
          FROM public.stock_reservations
          WHERE product_id = ANY(${[...quantities.keys()]}::uuid[])
            AND status = 'reserved' AND expires_at > statement_timestamp()
          GROUP BY product_id
        `
      : [];
    const reservedByProduct = new Map<string, number>(reserved.map(({ product_id, quantity }) => [product_id, Number(quantity)] as const));

    let cents = 0;
    for (const product of products) {
      const quantity = quantities.get(product.id)!;
      if (!product.is_active || product.stock - (reservedByProduct.get(product.id) ?? 0) < quantity) {
        throw new OrderError(`${product.name} finns inte i önskat antal.`);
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

    return orderId;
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
