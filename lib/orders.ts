import "server-only";

import { sql } from "./db";

export type OrderCustomer = { id: string; email: string };
export type Delivery = { name: string; address: string; postalCode: string; city: string };

export class OrderError extends Error {}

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

  return sql.begin(async (transaction) => {
    // The profile lock serializes submissions by the same customer, including retries.
    const [profile] = await transaction`
      SELECT id FROM public.profiles WHERE id = ${customer.id} FOR UPDATE
    `;
    if (!profile) throw new OrderError("Kundprofilen saknas.");

    const [existing] = await transaction<{ id: string }[]>`
      SELECT id FROM public.orders WHERE id = ${orderId} AND user_id = ${customer.id}
    `;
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

    let cents = 0;
    for (const product of products) {
      const quantity = quantities.get(product.id)!;
      if (!product.is_active || product.stock < quantity) {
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
      await transaction`
        UPDATE public.products SET stock = stock - ${quantity} WHERE id = ${product.id}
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

// Temporary stubs for Stripe functionality - merge conflict resolution in progress
export async function listActiveStripeOrders() {
  return [];
}

export async function reconcileExpiredCustomerOrders() {
  return [];
}

export async function getOwnedStripeOrder() {
  return null;
}

export async function listExpiredStripeOrdersForCustomer() {
  return [];
}

export async function listExpiredUnresolvedStripeOrders() {
  return [];
}

export async function releaseExpiredStripeOrder() {
  return false;
}

export async function confirmStripePayment() {
  return false;
}

export async function getPaidStripeOrderItems() {
  return [];
}

export async function beginStripeCheckout() {
  throw new Error("Stripe checkout is temporarily unavailable");
}
