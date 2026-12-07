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
let pendingCheckouts: string[] = [];

function readCart() {
  const raw = localStorage.getItem(key);
  if (raw === lastRaw) return lastLines;
  lastRaw = raw;
  try {
    // Existing carts were stored as a plain array.
    const stored = JSON.parse(raw ?? "[]");
    const parsed: unknown = Array.isArray(stored) ? stored : stored?.lines;
    pendingCheckouts = Array.isArray(stored?.pendingCheckouts)
      ? stored.pendingCheckouts.filter((id: unknown) => typeof id === "string")
      : [];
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
    pendingCheckouts = [];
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

function save(lines: CartLine[], checkouts = pendingCheckouts) {
  localStorage.setItem(key, JSON.stringify({ lines, pendingCheckouts: checkouts }));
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
  save(empty, []);
}


export function rememberCheckout(orderId: string) {
  const lines = readCart();
  if (!pendingCheckouts.includes(orderId)) save(lines, [...pendingCheckouts, orderId]);
}

export function applyPaidCheckout(orderId: string, items: { id: string; quantity: number }[]) {
  const lines = readCart();
  if (!pendingCheckouts.includes(orderId)) return;
  const quantities = new Map(items.map(({ id, quantity }) => [id, quantity] as const));
  const remaining = lines.map((line) => ({
    ...line,
    quantity: line.quantity - (quantities.get(line.id) ?? 0),
  })).filter((line) => line.quantity > 0);
  save(remaining, pendingCheckouts.filter((id) => id !== orderId));
}
