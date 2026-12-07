import Stripe from "stripe";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  begin: vi.fn(),
  query: vi.fn(),
  user: vi.fn(),
  create: vi.fn(),
  retrieve: vi.fn(),
  expire: vi.fn(),
  readOrder: vi.fn(),
  release: vi.fn(),
  expiredOrders: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("../lib/db", () => ({ sql: { begin: mocks.begin } }));
vi.mock("../lib/profile", () => ({ getVerifiedUser: mocks.user }));
vi.mock("../lib/orders", async (importOriginal) => ({
  ...await importOriginal<typeof import("../lib/orders")>(),
  getOwnedStripeOrder: mocks.readOrder,
  releaseExpiredStripeOrder: mocks.release,
  listExpiredUnresolvedStripeOrders: mocks.expiredOrders,
}));
vi.mock("stripe", async (importOriginal) => {
  const { default: RealStripe } = await importOriginal<typeof import("stripe")>();
  class StripeMock {
    static errors = RealStripe.errors;
    checkout = { sessions: { create: mocks.create, retrieve: mocks.retrieve, expire: mocks.expire } };
  }
  return { default: StripeMock };
});

import { CheckoutPaymentCompleted, createCheckoutSession, expireOwnedCheckoutSession, reconcileExpiredStripeReservations } from "../lib/stripe";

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
    if (query.includes("FROM public.profiles")) return [{ id: "customer" }];
    if (query.includes("SELECT status,") || query.includes("SELECT id, email")) return [order];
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
    expect(sql[1].values).toEqual([orderId, "customer", false]);
    expect(sql[5].sql).toContain("FOR UPDATE OF product");
    expect(sql[6].values).toEqual([session.expires_at - 1, orderId, session.expires_at - 1]);
    expect(sql[7].values).toEqual([session.id, orderId]);
  });

  it("requires authentication and an owned pending order", async () => {
    mocks.user.mockResolvedValueOnce(null);
    await expect(createCheckoutSession(orderId)).rejects.toThrow("Logga in");
    expect(mocks.begin).not.toHaveBeenCalled();
    mocks.query.mockResolvedValueOnce([{ id: "customer" }]).mockResolvedValueOnce([]);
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
    mocks.query.mockResolvedValueOnce([{ id: "customer" }]).mockResolvedValueOnce([{ ...order, stripe_checkout_session_id: session.id }]);
    await expect(createCheckoutSession(orderId, { existingOnly: true })).resolves.toHaveProperty("sessionId", session.id);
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


describe("explicit checkout cancellation", () => {
  const owned = { ...order, status: "pending", stripe_checkout_session_id: session.id };
  const unpaid = { ...session, payment_status: "unpaid" };

  beforeEach(() => {
    mocks.readOrder.mockResolvedValue(owned);
    mocks.retrieve.mockResolvedValue(unpaid);
    mocks.expire.mockResolvedValue({ ...unpaid, status: "expired" });
  });

  it("releases the reservation before returning once Stripe confirms expiry", async () => {
    await expireOwnedCheckoutSession(orderId);
    expect(mocks.expire).toHaveBeenCalledWith(session.id);
    expect(mocks.release).toHaveBeenCalledWith(orderId, session.id);
  });

  it("can finish releasing an already expired session if the webhook has not arrived", async () => {
    mocks.retrieve.mockResolvedValue({ ...unpaid, status: "expired" });
    await expireOwnedCheckoutSession(orderId);
    expect(mocks.expire).not.toHaveBeenCalled();
    expect(mocks.release).toHaveBeenCalledWith(orderId, session.id);
  });

  it("keeps the reservation if Stripe did not confirm an expired unpaid session", async () => {
    mocks.expire.mockResolvedValue({ ...unpaid, status: "complete", payment_status: "paid" });
    await expect(expireOwnedCheckoutSession(orderId)).rejects.toThrow("kan inte avbrytas");
    expect(mocks.release).not.toHaveBeenCalled();
  });

  it("keeps the reservation if the Stripe request fails", async () => {
    mocks.expire.mockRejectedValue(new Error("Network timeout"));
    await expect(expireOwnedCheckoutSession(orderId)).rejects.toThrow("Network timeout");
    expect(mocks.release).not.toHaveBeenCalled();
  });
});


describe("reconciling expired reservations at checkout", () => {
  beforeEach(() => {
    mocks.expiredOrders.mockResolvedValue([{ id: orderId, stripe_checkout_session_id: session.id }]);
  });

  it("releases a matching expired and unpaid Stripe session", async () => {
    mocks.retrieve.mockResolvedValue({ ...session, status: "expired", payment_status: "unpaid" });
    await reconcileExpiredStripeReservations(["product"]);
    expect(mocks.expiredOrders).toHaveBeenCalledWith(["product"]);
    expect(mocks.release).toHaveBeenCalledWith(orderId, session.id);
  });

  it.each([
    { status: "complete", payment_status: "paid" },
    { status: "open", payment_status: "unpaid" },
    { status: "expired", payment_status: "unpaid", metadata: { order_id: "different-order" } },
  ])("keeps reservations for unverified expiry: %o", async (changes) => {
    mocks.retrieve.mockResolvedValue({ ...session, ...changes });
    await reconcileExpiredStripeReservations(["product"]);
    expect(mocks.release).not.toHaveBeenCalled();
  });
});


it("recognizes a verified completed payment when the customer resumes from the cart", async () => {
  mocks.query.mockResolvedValueOnce([{ id: "customer" }])
    .mockResolvedValueOnce([{ ...order, stripe_checkout_session_id: session.id }]);
  mocks.retrieve.mockResolvedValue({ ...session, status: "complete", payment_status: "paid", url: null });

  await expect(createCheckoutSession(orderId, { existingOnly: true })).rejects.toBeInstanceOf(CheckoutPaymentCompleted);
  expect(mocks.create).not.toHaveBeenCalled();
  expect(statements().some(({ sql }) => sql.includes("UPDATE public."))).toBe(false);
});


it("recognizes an already paid session during cancellation without releasing its stock", async () => {
  mocks.readOrder.mockResolvedValue({ ...order, status: "pending", stripe_checkout_session_id: session.id });
  mocks.retrieve.mockResolvedValue({ ...session, status: "complete", payment_status: "paid" });

  await expect(expireOwnedCheckoutSession(orderId)).rejects.toBeInstanceOf(CheckoutPaymentCompleted);
  expect(mocks.expire).not.toHaveBeenCalled();
  expect(mocks.release).not.toHaveBeenCalled();
});
