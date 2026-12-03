"use client";

import Link from "next/link";
import { useCart } from "../app/cart/cart-store";

export default function CartLink() {
  const count = useCart().reduce((total, item) => total + item.quantity, 0);

  return (
    <Link href="/cart" className="auth-header__cart">
      CART
      <span className="auth-header__cart-count" role="status" aria-atomic="true" aria-label="Items in cart">
        {count}
      </span>
    </Link>
  );
}