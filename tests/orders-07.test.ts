import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ user: vi.fn(), reserve: vi.fn(), legacy: vi.fn(), session: vi.fn() }));

vi.mock("../lib/profile", () => ({ getVerifiedUser: mocks.user }));
vi.mock("../lib/orders", () => ({
  createPendingOrder: mocks.reserve,
  createOrder: mocks.legacy,
  OrderError: class extends Error {},
}));
vi.mock("../lib/stripe", async () => {
  const { OrderError } = await import("../lib/orders");
  return {
    createCheckoutSession: mocks.session,
    CheckoutSessionRejected: class extends OrderError {},
  };
});

import { beginStripeCheckout } from "../app/checkout/actions";
import { CheckoutSessionRejected } from "../lib/stripe";

const url = "https://checkout.stripe.com/c/pay/cs_test_example";

beforeEach(() => {
  vi.resetAllMocks();
  mocks.user.mockResolvedValue({ userId: "customer", email: "customer@example.invalid" });
  mocks.reserve.mockResolvedValue("pending-order");
  mocks.session.mockResolvedValue({ url });
});

describe("ORDERS-07", () => {
  it("uses the pending order and returns only the Stripe adapter's URL", async () => {
    const form = new FormData();
    form.set("redirect", "https://example.invalid/");
    form.set("name", "Customer");
    const items = [{ id: "candle", quantity: 2 }];
    await expect(beginStripeCheckout("request", form, items)).resolves.toEqual({ url });
    expect(mocks.reserve).toHaveBeenCalledWith(
      { id: "customer", email: "customer@example.invalid" },
      "request",
      { name: "Customer", address: "", postalCode: "", city: "" },
      items,
    );
    expect(mocks.session).toHaveBeenCalledWith("pending-order");
    expect(mocks.legacy).not.toHaveBeenCalled();
  });

  it("never creates a Stripe session when the server session is missing", async () => {
    mocks.user.mockResolvedValue(null);
    await expect(beginStripeCheckout("request", new FormData(), [])).resolves.toHaveProperty("error");
    expect(mocks.reserve).not.toHaveBeenCalled();
    expect(mocks.session).not.toHaveBeenCalled();
  });

  it("allows a new order ID after a definitive rejection", async () => {
    mocks.session.mockRejectedValue(new CheckoutSessionRejected("Starta en ny beställning."));
    await expect(beginStripeCheckout("request", new FormData(), [])).resolves.toEqual({
      error: "Starta en ny beställning.", restart: true,
    });
  });

  it("preserves the retry ID on an ambiguous failure and does not expose provider details", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      mocks.session.mockRejectedValue(new Error("provider details"));
      await expect(beginStripeCheckout("request", new FormData(), [])).resolves.toEqual({
        error: "Betalningssidan kunde inte öppnas. Försök igen. Din varukorg finns kvar.",
      });
    } finally {
      log.mockRestore();
    }
  });
});
