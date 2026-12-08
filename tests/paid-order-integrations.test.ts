import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ sql: vi.fn(), email: vi.fn(), stock: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("../lib/db", () => ({ sql: mocks.sql }));
vi.mock("../lib/email-adapter", () => ({ sendOrderConfirmation: mocks.email }));
vi.mock("../lib/integrations/search", () => ({ updateProductStockInAlgolia: mocks.stock }));

import { publishPaidOrder } from "../lib/paid-order-integrations";

const item = {
  email: "customer@example.invalid", customer_name: "Test", created_at: new Date("2026-12-08"),
  total_amount: "149.00", delivery_address: "Test street", postal_code: "12345", city: "Test",
  product_id: "candle", product_name: "Candle", quantity: 1, unit_price: "149.00", stock: 5,
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.sql.mockResolvedValueOnce([item]).mockResolvedValue([]);
  mocks.email.mockResolvedValue({ success: true });
});

describe("paid order integrations", () => {
  it("uses the saved order and current PostgreSQL stock and records accepted mail", async () => {
    await publishPaidOrder("order");
    expect(mocks.email).toHaveBeenCalledWith(expect.objectContaining({
      orderId: "order", customerEmail: item.email, total: 149,
      items: [{ productName: "Candle", quantity: 1, unitPrice: 149 }],
    }));
    expect(mocks.stock).toHaveBeenCalledWith("candle", 5);
    expect(mocks.sql.mock.calls[1][0].join("")).toContain("SET confirmation_email_sent_at");
  });

  it("updates Algolia even when Resend rejects the mail", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      mocks.email.mockResolvedValue({ success: false });
      await publishPaidOrder("order");
      expect(mocks.stock).toHaveBeenCalledWith("candle", 5);
      expect(mocks.sql).toHaveBeenCalledTimes(1);
      expect(log).toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });

  it("records the email even if an Algolia update fails", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      mocks.stock.mockRejectedValue(new Error("Algolia unavailable"));
      await publishPaidOrder("order");
      expect(mocks.email).toHaveBeenCalledTimes(1);
      expect(mocks.sql).toHaveBeenCalledTimes(2);
      expect(log).toHaveBeenCalled();
    } finally {
      log.mockRestore();
    }
  });
});
