import Link from "next/link";
import { redirect } from "next/navigation";
import { listActiveStripeOrders } from "../../lib/orders";
import { getCurrentProfile, getVerifiedUser } from "../../lib/profile";
import styles from "../cart/orders.module.css";
import ActivePayments from "./active-payments";
import CheckoutForm from "./checkout-form";

export default async function CheckoutPage() {
  const user = await getVerifiedUser();
  if (!user) redirect("/login?next=checkout");

  const [profile, active] = await Promise.all([
    getCurrentProfile(),
    listActiveStripeOrders(user.userId),
  ]);
  if (!profile) redirect("/login?next=checkout");

  if (active.length > 0) {
    return (
      <main className={styles.page}>
        <section className={styles.content}>
          <h1>KASSA</h1>
          <ActivePayments orders={active} />
          <Link href="/cart">Tillbaka till varukorgen</Link>
        </section>
      </main>
    );
  }

  return <CheckoutForm profile={profile} />;
}
