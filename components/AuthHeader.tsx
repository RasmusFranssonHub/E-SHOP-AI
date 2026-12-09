import Link from "next/link";
import { createClient } from "../lib/supabase/server";
import CartLink from "./CartLink";
import LogoutButton from "./LogoutButton";

export default async function AuthHeader() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims.sub);

  return (
    <header className="auth-header">
      <div className="auth-header__shop">
        <Link href="/">SHOP</Link>
      </div>

      <Link className="auth-header__brand" href="/">
        SOLÉ Studio
      </Link>

      <nav className="auth-header__navigation" aria-label="Main navigation">
        <Link href="/search" aria-label="Search">
          <svg
            aria-hidden="true"
            style={{ display: "block" }}
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
        </Link>
        {signedIn && <Link href="/profile">ACCOUNT</Link>}
        <CartLink />
        {signedIn ? <LogoutButton /> : <Link href="/login">LOG IN</Link>}
      </nav>
    </header>
  );
}
