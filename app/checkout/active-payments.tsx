import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckoutPaymentCompleted, createCheckoutSession, expireOwnedCheckoutSession } from "../../lib/stripe";

type Payment = { id: string; created_at: Date; total_amount: string };
const date = new Intl.DateTimeFormat("sv-SE", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Stockholm" });
const money = new Intl.NumberFormat("sv-SE", { style: "currency", currency: "SEK" });

export default function ActivePayments({ orders, inCart = false, error }: { orders: Payment[]; inCart?: boolean; error?: string }) {
  if (!orders.length) return null;

  return (
    <section aria-labelledby="active-payments">
      <h2 id="active-payments">Pågående betalning</h2>
      <p>Slutför eller avbryt den pågående betalningen innan du startar en ny order.</p>
      {error === "cancel" && <p role="alert">Betalningen kunde inte avbrytas. Försök igen eller kontrollera orderhistoriken.</p>}
      {error === "resume" && <p role="alert">Betalningen kunde inte öppnas. Försök igen eller avbryt betalningen.</p>}
      <ul>
        {orders.map((order) => {
          const orderId = order.id;
          async function resume() {
            "use server";
            let url: string;
            try {
              ({ url } = await createCheckoutSession(orderId, { existingOnly: true }));
            } catch (error) {
              if (error instanceof CheckoutPaymentCompleted) redirect(`/checkout/return?order=${orderId}`);
              redirect(inCart ? "/cart?paymentError=resume" : `/checkout/cancel?order=${orderId}&error=resume`);
            }
            redirect(url);
          }

          async function cancel() {
            "use server";
            try {
              await expireOwnedCheckoutSession(orderId);
            } catch (error) {
              if (error instanceof CheckoutPaymentCompleted) redirect(`/checkout/return?order=${orderId}`);
              redirect("/cart?paymentError=cancel");
            }
            redirect("/cart");
          }

          return (
            <li key={orderId}>
              <p>{date.format(order.created_at)} · {money.format(Number(order.total_amount))}</p>
              <form action={resume}>
                <button type="submit">Slutför betalningen</button>{" "}
                {inCart ? (
                  <button type="submit" formAction={cancel}>Avbryt betalningen</button>
                ) : (
                  <Link href={`/checkout/cancel?order=${orderId}`}>Avbryt betalningen</Link>
                )}
              </form>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
