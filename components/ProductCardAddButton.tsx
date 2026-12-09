"use client";

import { useState } from "react";

import { addToCart } from "../app/cart/cart-store";
import type { Product } from "../lib/products";

import styles from "./ProductCardAddButton.module.css";

type ProductCardAddButtonProps = {
  product: Product;
};

export function addProductToCart(product: Product): boolean {
  return addToCart(
    {
      id: product.id,
      name: product.name,
      price: product.price,
      imageUrl: product.image_url,
      stock: product.stock,
    },
    1,
  );
}

export function ProductCardAddButton({ product }: ProductCardAddButtonProps) {
  const [message, setMessage] = useState("");
  const outOfStock = product.stock === 0;

  function handleAddToCart() {
    setMessage(
      addProductToCart(product)
        ? `${product.name} added to cart.`
        : "The cart has reached the available stock for this candle.",
    );
  }

  return (
    <div className={styles.container}>
      <button
        className={styles.button}
        type="button"
        disabled={outOfStock}
        onClick={handleAddToCart}
      >
        {outOfStock ? "Out of stock" : "Add to cart"}
      </button>
      {message && (
        <p className={styles.message} role="status">
          {message}
        </p>
      )}
    </div>
  );
}
