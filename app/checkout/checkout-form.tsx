"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { submitOrder } from "./actions";
import { clearCart, useCart } from "../cart/cart-store";
import ProductThumbnail from "../cart/product-thumbnail";
import styles from "../cart/orders.module.css";

const format = new Intl.NumberFormat("sv-SE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type Profile = { full_name: string; email: string; address: string | null; postal_code: string | null };

export default function CheckoutForm({ profile }: { profile: Profile }) {
  const cart = useCart();
  const total = cart.reduce((sum, line) => sum + Number(line.price.replace(".", "")) * line.quantity, 0);

  const requestId = useRef<string | null>(null);
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || !cart.length) return;
    const form = new FormData(event.currentTarget);
    submitting.current = true;
    setPending(true);
    setError("");

    try {
      requestId.current ??= crypto.randomUUID();
      const items = cart.map(({ id, quantity }) => ({ id, quantity }));
      const result = await submitOrder(requestId.current, form, items);
      if (result.id) {
        setConfirmation(result.id);
        clearCart();
      } else {
        setError(result.error ?? "Beställningen kunde inte slutföras.");
      }
    } catch {
      setError("Det gick inte att slutföra åtgärden. Kontrollera orderhistoriken innan du försöker igen.");
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.content}>
        <h1>KASSA</h1>
        {confirmation ? (
          <section aria-labelledby="order-confirmation">
            <h2 id="order-confirmation">Tack för din beställning!</h2>
            <p>Ordernummer: {confirmation}</p>
            <Link href="/profile/orders">Visa orderhistorik</Link>
            {error && <p role="alert">{error}</p>}
          </section>
        ) : cart.length === 0 ? <p>Din varukorg är tom.</p> : (
          <form method="post" className={styles.checkout} onSubmit={handleSubmit} aria-busy={pending}>
            <fieldset className={styles.delivery} disabled={pending}>
              <label>Namn<input name="name" defaultValue={profile.full_name} autoComplete="name" required maxLength={200} /></label>
              <label>E-post<input type="email" autoComplete="email" value={profile.email} readOnly /></label>
              <label>Leveransadress<input name="address" defaultValue={profile.address ?? ""} autoComplete="street-address" required maxLength={200} /></label>
              <div className={styles.locality}>
                <label>Postnummer<input name="postalCode" defaultValue={profile.postal_code ?? ""} autoComplete="postal-code" required maxLength={200} /></label>
                <label>Ort<input name="city" autoComplete="address-level2" required maxLength={200} /></label>
              </div>
            </fieldset>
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
              <button type="submit" className={styles.placeOrder} disabled={pending}>
                {pending ? "SLUTFÖR BESTÄLLNING …" : "SLUTFÖR BESTÄLLNING"} <span aria-hidden="true">→</span>
              </button>
              {error && <p role="alert">{error}</p>}
            </aside>
          </form>
        )}
        <div className={styles.footer}><Link href="/cart">← Tillbaka till varukorgen</Link></div>
      </section>
    </main>
  );
}
