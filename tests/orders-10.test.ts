import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { sql } = vi.hoisted(() => ({ sql: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("../lib/db", () => ({ sql }));

import { applyPaidCheckout, rememberCheckout } from "../app/cart/cart-store";
import { getOwnedStripeOrder, getPaidStripeOrderItems } from "../lib/orders";

const orderId = "20000000-0000-4000-8000-000000000001";
const cartKey = "sole-studio-cart";
const candle = { id: "candle", name: "Candle", price: "15.00", imageUrl: "", stock: 5, quantity: 3 };
const other = { ...candle, id: "other", quantity: 1 };

beforeEach(() => {
  sql.mockReset();
  const values = new Map([[cartKey, JSON.stringify([candle, other])]]);
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  });
  vi.stubGlobal("window", new EventTarget());
});

afterEach(() => vi.unstubAllGlobals());

describe("ORDERS-10", () => {
  it("only reads Stripe orders belonging to the authenticated customer", async () => {
    sql.mockResolvedValueOnce([]);
    await expect(getOwnedStripeOrder("customer", orderId)).resolves.toBeNull();
    const [query, ...values] = sql.mock.calls[0];
    expect(query.join("?")).toContain("user_id = ?");
    expect(values).toEqual([orderId, "customer"]);
  });

  it("reads purchased quantities only for paid Stripe orders owned by the customer", async () => {
    sql.mockResolvedValueOnce([]);
    await getPaidStripeOrderItems("customer", orderId);
    const [query, ...values] = sql.mock.calls[0];
    expect(query.join("?")).toContain("orders.status = 'paid'");
    expect(query.join("?")).toContain("orders.user_id = ?");
    expect(values).toEqual([orderId, "customer"]);
  });

  it("leaves an unrelated or untracked cart untouched", () => {
    applyPaidCheckout(orderId, [{ id: candle.id, quantity: 2 }]);
    expect(JSON.parse(localStorage.getItem(cartKey)!)).toEqual([candle, other]);
  });

  it("preserves the cart during checkout and subtracts paid items only once", () => {
    rememberCheckout(orderId);
    expect(JSON.parse(localStorage.getItem(cartKey)!).lines).toEqual([candle, other]);

    applyPaidCheckout(orderId, [{ id: candle.id, quantity: 2 }]);
    applyPaidCheckout(orderId, [{ id: candle.id, quantity: 2 }]);
    expect(JSON.parse(localStorage.getItem(cartKey)!)).toEqual({
      lines: [{ ...candle, quantity: 1 }, other],
      pendingCheckouts: [],
    });
  });
});
