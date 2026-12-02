"use client";

import Link from "next/link";
import { removeFromCart, updateCartQuantity, useCart } from "./cart-store";
import ProductThumbnail from "./product-thumbnail";
import styles from "./orders.module.css";

const format = new Intl.NumberFormat("sv-SE", { minimumFractionDigits: 2 });

export default function CartPage() {
  const cart = useCart();
  const total = cart.reduce((sum, line) => sum + Number(line.price.replace(".", "")) * line.quantity, 0);

  return (
    <main className={styles.page}>
      <nav className={styles.nav} aria-label="Butik">
        <Link href="/">SHOP</Link>
        <Link href="/" className={styles.brand}>SOLÉ Studio</Link>
        <div><Link href="/login">ACCOUNT</Link> <Link href="/cart" aria-current="page">CART</Link></div>
      </nav>
      <section className={styles.content}>
        <h1>DIN VARUKORG</h1>
        {cart.length === 0 ? <p>Din varukorg är tom.</p> : (
          <ul className={styles.items}>
            {cart.map((line) => (
              <li key={line.id} className={styles.line}>
                <ProductThumbnail name={line.name} imageUrl={line.imageUrl} />
                <strong>{line.name}</strong>
                <span>{format.format(Number(line.price))}</span>
                <div className={styles.quantity} role="group" aria-label={`Antal för ${line.name}`}>
                  <button type="button" aria-label="Minska antal" disabled={line.quantity <= 1} onClick={() => updateCartQuantity(line.id, line.quantity - 1)}>−</button>
                  <span>{line.quantity}</span>
                  <button type="button" aria-label="Öka antal" disabled={line.quantity >= line.stock} onClick={() => updateCartQuantity(line.id, line.quantity + 1)}>+</button>
                </div>
                <span>{format.format(Number(line.price) * line.quantity)}</span>
                <button className={styles.remove} type="button" aria-label={`Ta bort ${line.name}`} onClick={() => removeFromCart(line.id)}>×</button>
              </li>
            ))}
          </ul>
        )}
        <div className={styles.footer}>
          <Link href="/">← Fortsätt handla</Link>
          {cart.length > 0 && (
            <div className={styles.summary}>
              <p><strong>Totalt</strong><strong>{format.format(total / 100)}</strong></p>
              <Link className={styles.primary} href="/checkout">GÅ TILL KASSAN <span aria-hidden="true">→</span></Link>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
