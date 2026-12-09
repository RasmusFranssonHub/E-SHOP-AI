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
        {order.status === "paid" && (
          <>
            <div className={styles.confirmationIcon} aria-hidden="true">
              <svg
                width="28"
                height="28"
                viewBox="0 0 32 32"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="16" cy="16" r="14" />
                <path d="m9 16 4.5 4.5L23 11" />
              </svg>
            </div>
            <p className={styles.eyebrow}>ORDER CONFIRMED</p>
          </>
        )}
        <h1 className={styles.title}>
          {order.status === "paid"
            ? "Thank you for your order"
            : order.status === "cancelled"
              ? "Order canceled"
              : "Payment confirmation pending"}
        </h1>
        {order.status === "paid" && (
          <p className={styles.emailConfirmation}>
            We&apos;ve sent a confirmation to your email.
          </p>
        )}
        <PaymentStatus orderId={order.id} status={order.status} items={items} />
        <div className={styles.footer}>
          <Link className={styles.button} href="/profile/orders">
            View order history
          </Link>
          <Link className={`${styles.button} ${styles.secondaryButton}`} href="/products">
            Continue shopping
          </Link>
        </div>
      </section>
    </main>
  );
}
