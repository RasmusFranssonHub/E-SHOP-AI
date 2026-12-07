import Link from "next/link";
import styles from "../../cart/orders.module.css";

export default function CheckoutReturnPage() {
  return (
    <main className={styles.page}>
      <section className={styles.content}>
        <h1>TILLBAKA FRÅN STRIPE</h1>
        <p>Betalningsstatus visas inte här ännu. Din varukorg finns kvar.</p>
        <div className={styles.footer}>
          <Link href="/profile/orders">Visa orderhistorik</Link>
          <Link href="/cart">Till varukorgen</Link>
        </div>
      </section>
    </main>
  );
}
