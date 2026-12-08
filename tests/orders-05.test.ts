import { beforeEach, describe, expect, it, vi } from "vitest";

const { begin, transaction, getVerifiedUser } = vi.hoisted(() => ({
  begin: vi.fn(),
  transaction: vi.fn(),
  getVerifiedUser: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("../lib/db", () => ({ sql: { begin } }));
vi.mock("../lib/profile", () => ({ getVerifiedUser }));

import { submitPendingOrder } from "../app/checkout/actions";
import { createOrder, createPendingOrder } from "../lib/orders";

const customer = { id: "10000000-0000-4000-8000-000000000001", email: "test@example.invalid" };
const orderId = "20000000-0000-4000-8000-000000000001";
const product = { id: "30000000-0000-4000-8000-000000000001", name: "Candle", price: "12.35", stock: 5, is_active: true };
const delivery = { name: "Test", address: "Test street", postalCode: "12345", city: "Test city" };

function calls() {
  return transaction.mock.calls.map(([strings, ...values]) => ({ sql: strings.join("?"), values }));
}

beforeEach(() => {
  vi.resetAllMocks();
  begin.mockImplementation(async (_options, run) => run(transaction));
  transaction.mockImplementation(async (strings: TemplateStringsArray) => {
    const query = strings.join("?");
    if (query.includes("FROM public.profiles")) return [{ id: customer.id }];
    if (query.includes("to_regclass")) return [{ installed: true }];
    if (query.includes("FROM public.products")) return [product];
    return [];
  });
});

describe("ORDERS-05", () => {
  it("uses database prices, merges quantities and reserves for 30 minutes without deducting stock", async () => {
    await expect(createPendingOrder(customer, orderId, delivery, [
      { id: product.id, quantity: 1, price: "0.01" },
      { id: product.id, quantity: 2 },
    ])).resolves.toBe(orderId);

    expect(begin).toHaveBeenCalledTimes(1);
    expect(calls().find(({ sql }) => sql.includes("INSERT INTO public.orders"))?.values).toContain("37.05");
    expect(calls().find(({ sql }) => sql.includes("INSERT INTO public.order_items"))?.values)
      .toEqual([orderId, product.id, product.name, product.price, 3]);
    expect(calls().find(({ sql }) => sql.includes("INSERT INTO public.stock_reservations"))?.sql)
      .toContain("INTERVAL '30 minutes'");
    expect(calls().some(({ sql }) => sql.includes("UPDATE public.products"))).toBe(false);
  });

  it("locks products before counting active reservations and rejects insufficient stock", async () => {
    transaction.mockResolvedValueOnce([{ id: customer.id }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ installed: true }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([product])
      .mockResolvedValueOnce([{ product_id: product.id, quantity: "3" }]);

    await expect(createPendingOrder(customer, orderId, delivery, [{ id: product.id, quantity: 3 }]))
      .rejects.toThrow("finns inte i önskat antal");
    const statements = calls();
    expect(statements[4].sql).toContain("ORDER BY id FOR UPDATE");
    expect(statements[5].sql).toContain("WHERE expires_at > statement_timestamp()");
    expect(statements[5].sql).toContain("AND status = 'reserved'");
    expect(statements.some(({ sql }) => sql.includes("INSERT INTO"))).toBe(false);
  });

  it("pauses checkout for an expired Stripe reservation while payment is unresolved", async () => {
    transaction.mockResolvedValueOnce([{ id: customer.id }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ installed: true }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([product])
      .mockResolvedValueOnce([{ product_id: product.id, quantity: "0", unresolved_quantity: "5" }]);

    await expect(createPendingOrder(customer, orderId, delivery, [{ id: product.id, quantity: 1 }]))
      .rejects.toThrow("tillfälligt reserverad");
    expect(calls().some(({ sql }) => sql.includes("INSERT INTO"))).toBe(false);
  });

  it("rejects invalid quantities before opening a transaction", async () => {
    await expect(createPendingOrder(customer, orderId, delivery, [{ id: product.id, quantity: 0 }]))
      .rejects.toThrow("ogiltig produkt eller mängd");
    expect(begin).not.toHaveBeenCalled();
  });

  it("propagates reservation insertion failures to the transaction boundary", async () => {
    const query = transaction.getMockImplementation()!;
    transaction.mockImplementation(async (strings: TemplateStringsArray) => {
      if (strings.join("?").includes("INSERT INTO public.stock_reservations")) throw new Error("Write failed");
      return query(strings);
    });
    await expect(createPendingOrder(customer, orderId, delivery, [{ id: product.id, quantity: 1 }]))
      .rejects.toThrow("Write failed");
    expect(begin).toHaveBeenCalledTimes(1);
  });

  it("rejects legacy pending order IDs in the reservation flow", async () => {
    transaction.mockResolvedValueOnce([{ id: customer.id }])
      .mockResolvedValueOnce([{ id: orderId }])
      .mockResolvedValueOnce([{ installed: true }])
      .mockResolvedValueOnce([]);
    await expect(createPendingOrder(customer, orderId, delivery, [{ id: product.id, quantity: 1 }]))
      .rejects.toThrow("Starta en ny beställning");
    expect(calls()[1].values).toEqual([orderId, customer.id]);
    expect(calls().some(({ sql }) => sql.includes("INSERT INTO"))).toBe(false);
  });

  it("keeps the existing checkout working before the migration", async () => {
    transaction.mockResolvedValueOnce([{ id: customer.id }])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ installed: false }]);
    await expect(createOrder(customer, orderId, delivery, [{ id: product.id, quantity: 1 }])).resolves.toBe(orderId);
    expect(calls().find(({ sql }) => sql.includes("UPDATE public.products"))?.values).toEqual([1, product.id]);
    expect(calls().some(({ sql }) => sql.includes("INSERT INTO public.stock_reservations"))).toBe(false);
  });

  it("requires a verified user at the server action", async () => {
    getVerifiedUser.mockResolvedValue(null);
    await expect(submitPendingOrder(orderId, new FormData(), [])).resolves.toHaveProperty("error");
    expect(begin).not.toHaveBeenCalled();
  });
});


it("rejects a new checkout before reserving stock when the customer has an active Stripe order", async () => {
  transaction.mockResolvedValueOnce([{ id: customer.id }])
    .mockResolvedValueOnce([])
    .mockResolvedValueOnce([{ installed: true }])
    .mockResolvedValueOnce([{ id: "another-order" }]);

  await expect(createPendingOrder(customer, orderId, delivery, [{ id: product.id, quantity: 1 }]))
    .rejects.toThrow("pågående betalning");
  expect(calls()[3].sql).toContain("expires_at > statement_timestamp()");
  expect(calls().some(({ sql }) => sql.includes("INSERT INTO"))).toBe(false);
});


it("allows a purchase from the units outside an unresolved expired reservation", async () => {
  transaction.mockResolvedValueOnce([{ id: customer.id }])
    .mockResolvedValueOnce([])
    .mockResolvedValueOnce([{ installed: true }])
    .mockResolvedValueOnce([])
    .mockResolvedValueOnce([product])
    .mockResolvedValueOnce([{ product_id: product.id, quantity: "1", unresolved_quantity: "2" }]);

  await expect(createPendingOrder(customer, orderId, delivery, [{ id: product.id, quantity: 2 }]))
    .resolves.toBe(orderId);
});
