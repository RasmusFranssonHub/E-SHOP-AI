"use client";

import { useSyncExternalStore } from "react";

export type CartProduct = {
  id: string;
  name: string;
  price: string;
  imageUrl: string;
  stock: number;
};

type CartLine = CartProduct & { quantity: number };

const key = "sole-studio-cart";
const empty: CartLine[] = [];
const changed = "sole-studio-cart-changed";
let lastRaw: string | null | undefined;
let lastLines = empty;

function readCart() {
  const raw = localStorage.getItem(key);
  if (raw === lastRaw) return lastLines;
  lastRaw = raw;
  try {
    const parsed: unknown = JSON.parse(raw ?? "[]");
    lastLines = Array.isArray(parsed)
      ? parsed.filter((line): line is CartLine =>
          line && typeof line.id === "string" && typeof line.name === "string" &&
          typeof line.imageUrl === "string" && typeof line.price === "string" &&
          /^\d{1,8}\.\d{2}$/.test(line.price) &&
          Number.isSafeInteger(line.stock) && Number.isSafeInteger(line.quantity) &&
          line.quantity > 0 && line.quantity <= line.stock)
      : empty;
  } catch {
    lastLines = empty;
  }
  return lastLines;
}

function subscribe(listener: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === key || event.key === null) listener();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(changed, listener);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(changed, listener);
  };
}

function save(lines: CartLine[]) {
  localStorage.setItem(key, JSON.stringify(lines));
  window.dispatchEvent(new Event(changed));
}

export function useCart() {
  return useSyncExternalStore(subscribe, readCart, () => empty);
}

export function addToCart(product: CartProduct, quantity: number) {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) return false;
  const lines = readCart();
  const existing = lines.find((line) => line.id === product.id);
  const next = (existing?.quantity ?? 0) + quantity;
  if (next > product.stock) return false;
  const line = { ...product, quantity: next };
  save(existing ? lines.map((item) => item.id === product.id ? line : item) : [...lines, line]);
  return true;
}

export function updateCartQuantity(id: string, quantity: number) {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) return;
  save(readCart().map((line) => line.id === id && quantity <= line.stock
    ? { ...line, quantity }
    : line));
}

export function removeFromCart(id: string) {
  save(readCart().filter((line) => line.id !== id));
}

export function clearCart() {
  save(empty);
}
