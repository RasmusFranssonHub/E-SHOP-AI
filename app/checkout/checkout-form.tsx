"use client";

import Link from "next/link";
import { useCart } from "../cart/cart-store";
import ProductThumbnail from "../cart/product-thumbnail";
import styles from "../cart/orders.module.css";

const format = new Intl.NumberFormat("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function CheckoutForm() {
  const cart = useCart();
  const total = cart.reduce((sum, line) => sum + Number(line.price.replace(".", "")) * line.quantity, 0);

  return (
    <main className={styles.page}>
      <nav className={styles.nav} aria-label="Butik">
        <Link href="/">SHOP</Link>
        <Link href="/" className={styles.brand}>SOLÉ Studio</Link>
        <div><Link href="/login">ACCOUNT</Link><Link href="/cart">CART</Link></div>
      </nav>
      <section className={styles.content}>
        <h1>KASSA</h1>
        {cart.length === 0 ? <p>Din varukorg är tom.</p> : (
          <div className={styles.checkout}>
            <form className={styles.delivery} onSubmit={(event) => event.preventDefault()}>
              <label>Namn<input name="name" autoComplete="name" required maxLength={200} /></label>
              <label>E-post<input name="email" type="email" autoComplete="email" required /></label>
              <label>Leveransadress<input name="address" autoComplete="street-address" required maxLength={200} /></label>
              <div className={styles.locality}>
                <label>Postnummer<input name="postalCode" autoComplete="postal-code" required maxLength={200} /></label>
                <label>Ort<input name="city" autoComplete="address-level2" required maxLength={200} /></label>
              </div>
            </form>
            <aside className={styles.checkoutSummary} aria-labelledby="order-summary">
              <h2 id="order-summary">Ordersammanfattning</h2>
              <ul>
                {cart.map((line) => (
                  <li key={line.id}>
                    <ProductThumbnail name={line.name} imageUrl={line.imageUrl} />
                    <div><strong>{line.name}</strong><p>Antal {line.quantity}</p></div>
                    <span>{format.format(Number(line.price.replace(".", "")) * line.quantity / 100)}</span>
                  </li>
                ))}
              </ul>
              <p className={styles.checkoutTotal}><strong>Totalt</strong><strong>{format.format(total / 100)}</strong></p>
              <button type="button" className={styles.placeOrder} disabled aria-describedby="checkout-login">
                SLUTFÖR BESTÄLLNING <span aria-hidden="true">→</span>
              </button>
              <p id="checkout-login">Beställning blir tillgänglig när inloggningen är inkopplad.</p>
            </aside>
          </div>
        )}
        <div className={styles.footer}><Link href="/cart">← Tillbaka till varukorgen</Link></div>
      </section>
    </main>
  );
}
