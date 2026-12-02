import Link from "next/link";

export default function AuthHeader() {
  return (
    <header className="auth-header">
      <Link className="auth-header__shop" href="/">
        SHOP
      </Link>

      <Link className="auth-header__brand" href="/">
        SOLÉ Studio
      </Link>

      <nav className="auth-header__navigation" aria-label="Main navigation">
        <Link href="/login">ACCOUNT</Link>
        <span>CART</span>
      </nav>
    </header>
  );
}