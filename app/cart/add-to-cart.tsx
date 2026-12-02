"use client";

import { useState } from "react";
import { addToCart, type CartProduct } from "./cart-store";

export default function AddToCart({ product, quantity = 1 }: {
  product: CartProduct;
  quantity?: number;
}) {
  const [message, setMessage] = useState("");
  return (
    <>
      <button
        type="button"
        disabled={product.stock < 1}
        onClick={() => {
          try {
            setMessage(addToCart(product, quantity)
              ? "Tillagd i varukorgen."
              : "Det finns inte tillräckligt många i lager.");
          } catch {
            setMessage("Varukorgen kunde inte sparas.");
          }
        }}
      >
        Lägg i varukorgen
      </button>
      {message && <span role="status">{message}</span>}
    </>
  );
}
