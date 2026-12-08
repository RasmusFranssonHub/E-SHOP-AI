import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getOwnedStripeOrder } from "../../../lib/orders";
import { getVerifiedUser } from "../../../lib/profile";
import { CheckoutPaymentCompleted, expireOwnedCheckoutSession } from "../../../lib/stripe";
import styles from "../../cart/orders.module.css";

export default async function CheckoutCancelPage({ searchParams }: {
  searchParams: Promise<{ order?: string; error?: string }>;
}) {
  const { order: orderId, error } = await searchParams;
  const user = await getVerifiedUser();
  if (!user) redirect("/login?next=checkout");
  const order = orderId ? await getOwnedStripeOrder(user.userId, orderId) : null;
  if (!order) notFound();

  const id = order.id;
  async function cancel() {
    "use server";
    try {
      await expireOwnedCheckoutSession(id);
    } catch (error) {
      if (error instanceof CheckoutPaymentCompleted) redirect(`/checkout/return?order=${id}`);
      redirect(`/checkout/cancel?order=${id}&error=1`);
    }
    redirect("/cart");
  }

  return (
    <main className={styles.page}>
      <section className={styles.content}>
        <h1>TILLBAKA FRÅN STRIPE</h1>
        {order.status === "pending" && (
          <form action={cancel}>
            <p>Avbryt betalningen för att stänga sessionen. Varukorgen sparas.</p>
            <button type="submit">Avbryt betalningen</button>
            {error && <p role="alert">{error === "resume" ? "Betalningen kunde inte återupptas. Kontrollera orderhistoriken eller avbryt försöket." : "Betalningen kunde inte avbrytas. Kontrollera orderhistoriken."}</p>}
          </form>
        )}
        <div className={styles.footer}>
          <Link href="/profile/orders">Visa orderhistorik</Link>
          <Link href="/cart">Till varukorgen</Link>
        </div>
      </section>
    </main>
  );
}
