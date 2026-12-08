import "server-only";

import { sql } from "./db";
import { sendOrderConfirmation } from "./email-adapter";
import { updateProductStockInAlgolia } from "./integrations/search";

type PurchasedProduct = {
  email: string;
  customer_name: string;
  created_at: Date;
  total_amount: string;
  delivery_address: string;
  postal_code: string;
  city: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: string;
  stock: number;
};

const orderDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" });

export async function publishPaidOrder(orderId: string) {
  const purchased = await sql<PurchasedProduct[]>`
    SELECT orders.email, orders.customer_name, orders.created_at,
           orders.total_amount::text, orders.delivery_address, orders.postal_code, orders.city,
           items.product_id, items.product_name, items.quantity, items.unit_price::text, products.stock
    FROM public.orders
    JOIN public.order_items AS items ON items.order_id = orders.id
    JOIN public.products ON products.id = items.product_id
    WHERE orders.id = ${orderId} AND orders.status = 'paid'
    ORDER BY items.product_id
  `;
  const order = purchased[0];
  if (!order) throw new Error("Paid order details are unavailable.");

  const sendEmail = async () => {
    const total = Number(order.total_amount);
    const result = await sendOrderConfirmation({
      orderId,
      customerEmail: order.email,
      customerName: order.customer_name,
      orderDate: orderDate.format(order.created_at),
      items: purchased.map((item) => ({
        productName: item.product_name,
        quantity: item.quantity,
        unitPrice: Number(item.unit_price),
      })),
      subtotal: total,
      tax: 0,
      total,
      deliveryAddress: {
        street: order.delivery_address,
        postalCode: order.postal_code,
        city: order.city,
      },
    });
    if (!result.success) throw new Error("Resend did not accept the order confirmation.");

    await sql`
      UPDATE public.orders SET confirmation_email_sent_at = statement_timestamp()
      WHERE id = ${orderId} AND status = 'paid' AND confirmation_email_sent_at IS NULL
    `;
  };

  const stocks = new Map(purchased.map((item) => [item.product_id, item.stock] as const));
  const jobs = [
    { name: "Resend", run: sendEmail },
    ...Array.from(stocks, ([id, stock]) => ({
      name: `Algolia product ${id}`,
      run: () => updateProductStockInAlgolia(id, stock),
    })),
  ];
  const results = await Promise.allSettled(jobs.map(async ({ run }) => run()));
  results.forEach((result, index) => {
    if (result.status === "rejected") {
      console.error("Paid order integration failed.", orderId, jobs[index].name,
        result.reason instanceof Error ? result.reason.name : "UnknownError");
    }
  });
}
