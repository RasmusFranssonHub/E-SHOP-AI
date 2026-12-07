import Stripe from "stripe";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  begin: vi.fn(),
  query: vi.fn(),
  user: vi.fn(),
  create: vi.fn(),
  retrieve: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("../lib/db", () => ({ sql: { begin: mocks.begin } }));
vi.mock("../lib/profile", () => ({ getVerifiedUser: mocks.user }));
vi.mock("stripe", async (importOriginal) => {
  const { default: RealStripe } = await importOriginal<typeof import("stripe")>();
  class StripeMock {
    static errors = RealStripe.errors;
    checkout = { sessions: { create: mocks.create, retrieve: mocks.retrieve } };
  }
  return { default: StripeMock };
});

import { createCheckoutSession } from "../lib/stripe";

const orderId = "20000000-0000-4000-8000-000000000001";
const order = { id: orderId, email: "test@example.invalid", total_amount: "24.70", stripe_checkout_session_id: null };
const items = [{ product_name: "Candle", unit_price: "12.35", quantity: 2 }];
const session = {
  id: "cs_test_example", url: "https://checkout.stripe.com/c/pay/cs_test_example",
  status: "open", mode: "payment", livemode: false, metadata: { order_id: orderId },
  currency: "sek", amount_total: 2470, expires_at: 1890000000, payment_method_types: ["card"],
};

function statements() {
  return mocks.query.mock.calls.map(([strings, ...values]) => ({ sql: strings.join("?"), values }));
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("APP_URL", "http://localhost:3000");
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_example");
  vi.stubEnv("STRIPE_PAYMENT_METHOD_CONFIGURATION_ID", "pmc_example");
  mocks.user.mockResolvedValue({ userId: "customer", email: order.email });
  mocks.begin.mockImplementation(async (_options, run) => run(mocks.query));
  mocks.query.mockImplementation(async (strings: TemplateStringsArray) => {
    const query = strings.join("?");
    if (query.includes("FROM public.orders")) return [order];
    if (query.includes("FROM public.order_items")) return items;
    if (query.includes("requested_expiry")) return [{ requested_expiry: session.expires_at }];
    if (query.includes("RETURNING id")) return [{ id: "reservation" }];
    return [];
  });
  mocks.create.mockResolvedValue(session);
  mocks.retrieve.mockResolvedValue(session);
});

afterEach(() => vi.unstubAllEnvs());

describe("ORDERS-06", () => {
  it("uses saved order amounts and persists the actual Stripe expiry before returning the URL", async () => {
    mocks.create.mockResolvedValue({ ...session, expires_at: session.expires_at - 1 });
    await expect(createCheckoutSession(orderId)).resolves.toEqual({ sessionId: session.id, url: session.url });
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({
      expires_at: session.expires_at,
      mode: "payment",
      ui_mode: "hosted_page",
      payment_method_configuration: "pmc_example",
      success_url: `http://localhost:3000/checkout/return?order=${orderId}`,
      cancel_url: `http://localhost:3000/checkout/cancel?order=${orderId}`,
      metadata: { order_id: orderId },
      line_items: [{ price_data: { currency: "sek", product_data: { name: "Candle" }, unit_amount: 1235 }, quantity: 2 }],
    }), { idempotencyKey: `checkout-session:${orderId}` });
    const sql = statements();
    expect(sql[0].values).toEqual([orderId, "customer"]);
    expect(sql[3].sql).toContain("FOR UPDATE OF product");
    expect(sql[4].values).toEqual([session.expires_at - 1, orderId, session.expires_at - 1]);
    expect(sql[5].values).toEqual([session.id, orderId]);
  });

  it("requires authentication and an owned pending order", async () => {
    mocks.user.mockResolvedValueOnce(null);
    await expect(createCheckoutSession(orderId)).rejects.toThrow("Logga in");
    expect(mocks.begin).not.toHaveBeenCalled();
    mocks.query.mockResolvedValueOnce([]);
    await expect(createCheckoutSession(orderId)).rejects.toThrow("kunde inte hittas");
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("releases a reservation only after a definitive Stripe request rejection", async () => {
    mocks.create.mockRejectedValue(new Stripe.errors.StripeInvalidRequestError({
      type: "invalid_request_error", statusCode: 400,
    }));
    await expect(createCheckoutSession(orderId)).rejects.toThrow("Stripe avvisade");
    expect(statements().some(({ sql }) => sql.includes("SET status = 'released'"))).toBe(true);
    expect(statements().some(({ sql }) => sql.includes("SET status = 'cancelled'"))).toBe(true);
  });

  it("keeps reservations on ambiguous failures and retries with the same request", async () => {
    mocks.create.mockRejectedValueOnce(new Error("Connection timeout"));
    await expect(createCheckoutSession(orderId)).rejects.toThrow("timeout");
    expect(statements().some(({ sql }) => sql.includes("UPDATE public."))).toBe(false);
    await expect(createCheckoutSession(orderId)).resolves.toHaveProperty("url", session.url);
    expect(mocks.create.mock.calls[0]).toEqual(mocks.create.mock.calls[1]);
  });

  it("reuses an attached session instead of creating another", async () => {
    mocks.query.mockResolvedValueOnce([{ ...order, stripe_checkout_session_id: session.id }]);
    await expect(createCheckoutSession(orderId)).resolves.toHaveProperty("sessionId", session.id);
    expect(mocks.retrieve).toHaveBeenCalledWith(session.id);
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("does not return a URL if the hold expired while Stripe was responding", async () => {
    const query = mocks.query.getMockImplementation()!;
    mocks.query.mockImplementation((strings: TemplateStringsArray) =>
      strings.join("?").includes("RETURNING id") ? [] : query(strings));
    await expect(createCheckoutSession(orderId)).rejects.toThrow("Lagerreservationen har gått ut");
    expect(statements().some(({ sql }) => sql.includes("SET stripe_checkout_session_id"))).toBe(false);
  });

  it("refuses sessions that allow delayed payment methods", async () => {
    mocks.create.mockResolvedValue({ ...session, payment_method_types: ["card", "sepa_debit"] });
    await expect(createCheckoutSession(orderId)).rejects.toThrow("kunde inte verifieras");
    expect(statements().some(({ sql }) => sql.includes("UPDATE public."))).toBe(false);
  });
});
