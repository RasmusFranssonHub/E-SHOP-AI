import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./account.module.css";

export default function AccountLayout({ active, children }: {
  active: "profile" | "orders";
  children: ReactNode;
}) {
  return (
    <div className={styles.layout}>
      <nav className={styles.sidebar} aria-label="Account">
        <Link href="/profile" aria-current={active === "profile" ? "page" : undefined}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="7" r="4" /><path d="M4 21a8 8 0 0 1 16 0Z" />
          </svg>
          MY PROFILE
        </Link>
        <Link href="/profile/orders" aria-current={active === "orders" ? "page" : undefined}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M5 10h14l-1 11H6Z M9 10V6a3 3 0 0 1 6 0v4 M12 14v3" />
          </svg>
          ORDER HISTORY
        </Link>
      </nav>
      <main className={styles.content}>{children}</main>
    </div>
  );
}
