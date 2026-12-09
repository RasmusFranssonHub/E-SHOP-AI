import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getOwnedStripeOrder, getPaidStripeOrderItems } from "../../../lib/orders";
import { getVerifiedUser } from "../../../lib/profile";
import { reconcileExpiredCustomerOrders } from "../../../lib/stripe";
import styles from "./page.module.css";
import PaymentStatus from "./payment-status";

export default async function CheckoutReturnPage({ searchParams }: {
  searchParams: Promise<{ order?: string }>;
}) {
  const { order: orderId } = await searchParams;
  if (!orderId || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(orderId)) notFound();

  const user = await getVerifiedUser();
  if (!user) redirect(`/login?next=payment&order=${orderId}`);

  await reconcileExpiredCustomerOrders(user.userId, orderId);
  const order = await getOwnedStripeOrder(user.userId, orderId);
  if (!order) notFound();

  const items = order.status === "paid" ? await getPaidStripeOrderItems(user.userId, order.id) : [];
  return (
    <main className={styles.page}>
      <section className={styles.content}>
        <h1 className={styles.title}>Payment status</h1>
        <PaymentStatus orderId={order.id} status={order.status} items={items} />
        <div className={styles.footer}>
          <Link className={styles.button} href="/profile/orders">
            View order history
          </Link>
          <Link className={`${styles.button} ${styles.secondaryButton}`} href="/cart">
            Return to cart
          </Link>
        </div>
      </section>
    </main>
  );
}
