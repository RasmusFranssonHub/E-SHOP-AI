"use client";

import { useState } from "react";

import { addToCart, type CartProduct } from "../app/cart/cart-store";

import styles from "./AddToCartForm.module.css";

type AddToCartFormProps = {
  product: CartProduct;
};

export default function AddToCartForm({ product }: AddToCartFormProps) {
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");

  function handleAddToCart() {
    const added = addToCart(product, quantity);
    setMessage(
      added
        ? `${product.name} added to cart.`
        : "The cart has reached the available stock for this candle.",
    );
  }

  return (
    <div className={styles.form}>
      <div className={styles.controls}>
        <div className={styles.quantity} aria-label="Quantity">
          <button
            type="button"
            aria-label="Decrease quantity"
            disabled={product.stock === 0 || quantity <= 1}
            onClick={() => setQuantity((current) => Math.max(1, current - 1))}
          >
            −
          </button>
          <span aria-live="polite">{quantity}</span>
          <button
            type="button"
            aria-label="Increase quantity"
            disabled={quantity >= product.stock}
            onClick={() =>
              setQuantity((current) => Math.min(product.stock, current + 1))
            }
          >
            +
          </button>
        </div>
        <button
          className={styles.addButton}
          type="button"
          disabled={product.stock === 0}
          onClick={handleAddToCart}
        >
          {product.stock === 0 ? "Out of stock" : "Add to cart"}
        </button>
      </div>
      {message && (
        <p className={styles.message} role="status">
          {message}
        </p>
      )}
    </div>
  );
}
