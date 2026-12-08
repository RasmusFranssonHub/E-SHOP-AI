import Stripe from "stripe";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { begin, query, publish } = vi.hoisted(() => ({ begin: vi.fn(), query: vi.fn(), publish: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("../lib/db", () => ({ sql: { begin } }));

vi.mock("../lib/paid-order-integrations", () => ({ publishPaidOrder: publish }));

import { POST } from "../app/api/stripe/webhook/route";

const key = "sk_test_example";
const secret = "whsec_example";
const orderId = "20000000-0000-4000-8000-000000000001";
const stripe = new Stripe(key);

function checkoutEvent(overrides: Record<string, unknown> = {}) {
  const payload = JSON.stringify({
    id: "evt_test_example",
    type: "checkout.session.completed",
    livemode: false,
    data: { object: {
      id: "cs_test_example", mode: "payment", status: "complete", payment_status: "paid",
      currency: "sek", amount_total: 15900, livemode: false,
      metadata: { order_id: orderId },
      ...overrides,
    } },
  });
  const signature = stripe.webhooks.generateTestHeaderString({ payload, secret });
  return { payload, signature };
}

function request(event = checkoutEvent()) {
  return new Request("http://localhost/api/stripe/webhook", {
    method: "POST",
    body: event.payload,
    headers: { "stripe-signature": event.signature },
  });
}

function statements() {
  return query.mock.calls.map(([strings]) => strings.join("?"));
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("STRIPE_SECRET_KEY", key);
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", secret);
  begin.mockImplementation(async (_options, run) => run(query));
});

afterEach(() => vi.unstubAllEnvs());

describe("ORDERS-08", () => {
  it("rejects a changed payload even when the original signature is valid", async () => {
    const event = checkoutEvent();
    const response = await POST(request({ ...event, payload: event.payload + " " }));
    expect(response.status).toBe(400);
    expect(begin).not.toHaveBeenCalled();
  });

  it("ignores unpaid sessions", async () => {
    expect((await POST(request(checkoutEvent({ payment_status: "unpaid" })))).status).toBe(200);
    expect(begin).not.toHaveBeenCalled();
  });

  it("matches the session and consumes reservations even after their clock deadline", async () => {
    query.mockResolvedValueOnce([{ status: "pending", total_amount: "159.00" }])
      .mockResolvedValueOnce([{ id: "product" }])
      .mockResolvedValueOnce([{ id: "reservation" }])
      .mockResolvedValueOnce([{ id: "product" }])
      .mockResolvedValueOnce([]);
    expect((await POST(request())).status).toBe(200);
    expect(query.mock.calls[0].slice(1)).toEqual([orderId, "cs_test_example"]);
    expect(statements()[1]).toContain("FOR UPDATE OF product");
    expect(statements()[2]).toContain("SET status = 'consumed'");
    expect(statements()[2]).not.toContain("expires_at");
    expect(statements()[3]).toContain("SET stock = product.stock -");
    expect(statements()[4]).toContain("SET status = 'paid'");
    expect(publish).toHaveBeenCalledExactlyOnceWith(orderId);
  });

  it("acknowledges duplicates and unrelated session IDs without touching inventory", async () => {
    query.mockResolvedValueOnce([{ status: "paid", total_amount: "159.00" }]).mockResolvedValueOnce([]);
    expect((await POST(request())).status).toBe(200);
    expect((await POST(request())).status).toBe(200);
    expect(statements()).toHaveLength(2);
    expect(publish).not.toHaveBeenCalled();
  });

  it("returns 500 on a stock conflict so Stripe can retry", async () => {
    query.mockResolvedValueOnce([{ status: "pending", total_amount: "159.00" }])
      .mockResolvedValueOnce([{ id: "product" }])
      .mockResolvedValueOnce([{ id: "reservation" }])
      .mockResolvedValueOnce([]);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      expect((await POST(request())).status).toBe(500);
      expect(statements().some((sql) => sql.includes("SET status = 'paid'"))).toBe(false);
    } finally {
      log.mockRestore();
    }
  });
});


describe("ORDERS-09", () => {
  function expiryEvent(paymentStatus = "unpaid") {
    const original = checkoutEvent({ status: "expired", payment_status: paymentStatus });
    const payload = original.payload.replace("checkout.session.completed", "checkout.session.expired");
    return { payload, signature: stripe.webhooks.generateTestHeaderString({ payload, secret }) };
  }

  it("cancels the matching pending order and releases its reservations without changing stock", async () => {
    query.mockResolvedValueOnce([{ id: orderId }]).mockResolvedValueOnce([]);
    expect((await POST(request(expiryEvent()))).status).toBe(200);
    expect(query.mock.calls[0].slice(1)).toEqual([orderId, "cs_test_example"]);
    expect(statements()[0]).toContain("AND status = 'pending'");
    expect(statements()[1]).toContain("SET status = 'released'");
    expect(statements().some((sql) => sql.includes("UPDATE public.products"))).toBe(false);
  });

  it("leaves paid orders, mismatches and previously cancelled orders untouched", async () => {
    query.mockResolvedValueOnce([]);
    expect((await POST(request(expiryEvent()))).status).toBe(200);
    expect(statements()).toHaveLength(1);
  });

  it("does not handle an expiry with an unverified signature or confirmed payment", async () => {
    const event = expiryEvent();
    expect((await POST(request({ ...event, signature: "invalid" }))).status).toBe(400);
    expect((await POST(request(expiryEvent("paid")))).status).toBe(200);
    expect(begin).not.toHaveBeenCalled();
  });
});
