import Image from "next/image";
import Link from "next/link";

import AuthHeader from "../components/AuthHeader";
import Footer from "../components/Footer";
import LogoutButton from "../components/LogoutButton";
import { ProductCard } from "../components/ProductCard";
import { createClient } from "../lib/supabase/server";
import { getProducts } from "../lib/products";

import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function Home() {
  const supabase = await createClient();
  const { data: authData, error: authError } = await supabase.auth.getClaims();
  const authUnavailable =
    authError && authError.name !== "AuthSessionMissingError";

  if (authUnavailable) {
    console.error(
      "Could not check authentication.",
      authError.code,
      authError.status,
    );
  }

  const products = await getProducts();

  return (
    <div className={styles.home}>
      <AuthHeader />
      <nav className={styles.accountLinks} aria-label="Account links">
        <Link href="/cart">Varukorg</Link>
        {authUnavailable ? (
          <p className={styles.authError} role="alert">
            Kunde inte kontrollera inloggningsstatus.
          </p>
        ) : authData?.claims ? (
          <>
            <Link href="/profile">My profile</Link>
            <LogoutButton />
          </>
        ) : null}
      </nav>

      <main className={styles.main}>
        <section className={styles.hero} aria-labelledby="welcome-title">
          <div className={styles.heroImage}>
            <Image
              className={styles.heroPhoto}
              src="/images/hero.png"
              alt="Amber Woods scented candle held in a hand"
              fill
              priority
              sizes="100vw"
            />
          </div>
          <div className={styles.heroContent}>
            <p className={styles.eyebrow}>INTRODUCING</p>
            <h1 id="welcome-title">SOLÉ Studio</h1>
            <Link className={styles.shopNow} href="/products">
              SHOP NOW
            </Link>
          </div>
        </section>

        <section className={styles.featured} aria-labelledby="featured-title">
          <div className={styles.featuredHeading}>
            <div>
              <p className={styles.eyebrow}>MADE FOR YOUR MOMENTS</p>
              <h2 id="featured-title">Our candles</h2>
            </div>
            <Link className={styles.viewAll} href="/products">
              View all products
            </Link>
          </div>
          {products.length === 0 ? (
            <p className={styles.empty}>No products available right now.</p>
          ) : (
            <div className={styles.productGrid}>
              {products.slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
