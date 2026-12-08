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
        <Link href="/">SHOP</Link>{" "}
        <Link href="/search">SEARCH</Link>
      </div>

      <Link className="auth-header__brand" href="/">
        SOLÉ Studio
      </Link>

      <nav className="auth-header__navigation" aria-label="Main navigation">
        {signedIn && <Link href="/profile">ACCOUNT</Link>}
        <CartLink />
        {signedIn ? <LogoutButton /> : <Link href="/login">LOG IN</Link>}
      </nav>
    </header>
  );
}
