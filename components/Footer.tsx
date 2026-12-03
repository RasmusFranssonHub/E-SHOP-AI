import Link from "next/link";

import styles from "./Footer.module.css";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.content}>
        <div>
          <Link className={styles.brand} href="/">
            SOLÉ Studio
          </Link>
          <p className={styles.slogan}>A little warmth, every day.</p>
        </div>
        <nav className={styles.links} aria-label="Footer navigation">
          <Link href="/products">Shop candles</Link>
          <Link href="/cart">Cart</Link>
        </nav>
        <p className={styles.copyright}>
          © {new Date().getFullYear()} SOLÉ Studio
        </p>
      </div>
    </footer>
  );
}
