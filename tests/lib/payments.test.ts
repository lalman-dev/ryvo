import { beforeEach, describe, expect, it, vi } from "vitest";

const { findById, updateOne, hasBlocking, refundsCreate } = vi.hoisted(() => ({
  findById: vi.fn(),
  updateOne: vi.fn(),
  hasBlocking: vi.fn(),
  refundsCreate: vi.fn(),
}));
vi.mock("@/models/Booking", () => ({ Booking: { findById, updateOne } }));
vi.mock("@/lib/booking", () => ({ hasBlockingBooking: hasBlocking }));
vi.mock("@/lib/stripe", () => ({ stripe: { refunds: { create: refundsCreate } } }));

import { settlePayment } from "@/lib/payments";

const ID = "a".repeat(24);
const booking = (o: Record<string, unknown> = {}) => ({
  _id: ID, vehicleId: "v1", startDate: new Date(), endDate: new Date(),
  totalPrice: 100, status: "pending", paymentStatus: "pending", ...o,
});
const pay = (o: Record<string, unknown> = {}) => ({
  bookingId: ID, paymentIntentId: "pi_1", amountMinor: 10000, currency: "aed", ...o,
});

beforeEach(() => {
  vi.resetAllMocks();
  hasBlocking.mockResolvedValue(false);
  updateOne.mockResolvedValue({ matchedCount: 1 });
});

describe("settlePayment", () => {
  it("confirms a valid payment and stores the intent id", async () => {
    findById.mockResolvedValue(booking());
    expect(await settlePayment(pay())).toBe("confirmed");
    expect(updateOne.mock.calls[0][1].$set).toMatchObject({ paymentStatus: "paid", status: "confirmed", stripePaymentIntentId: "pi_1" });
    expect(refundsCreate).not.toHaveBeenCalled();
  });

  it("is idempotent for an already settled intent", async () => {
    findById.mockResolvedValue(booking({ paymentStatus: "paid", stripePaymentIntentId: "pi_1" }));
    expect(await settlePayment(pay())).toBe("already_paid");
    expect(updateOne).not.toHaveBeenCalled();
    expect(refundsCreate).not.toHaveBeenCalled();
  });

  it.each([
    ["cancelled booking", booking({ status: "cancelled" }), pay()],
    ["wrong amount", booking(), pay({ amountMinor: 9999 })],
    ["wrong currency", booking(), pay({ currency: "usd" })],
    ["second payment for a paid booking", booking({ paymentStatus: "paid", stripePaymentIntentId: "pi_other" }), pay()],
    ["missing booking", null, pay()],
    ["intent not stored on booking (mobile)", booking({ stripePaymentIntentId: "pi_other" }), pay({ requireStoredIntent: true })],
  ])("refunds: %s", async (_name, doc, input) => {
    findById.mockResolvedValue(doc);
    expect(await settlePayment(input)).toBe("refunded");
    expect(updateOne).not.toHaveBeenCalled();
    expect(refundsCreate).toHaveBeenCalledWith({ payment_intent: "pi_1" }, { idempotencyKey: "ryvo-refund-pi_1" });
  });

  it("refunds when the dates were taken by someone else", async () => {
    findById.mockResolvedValue(booking());
    hasBlocking.mockResolvedValue(true);
    expect(await settlePayment(pay())).toBe("refunded");
    expect(refundsCreate).toHaveBeenCalledOnce();
  });

  it("refunds when it loses the atomic race", async () => {
    findById.mockResolvedValueOnce(booking()).mockResolvedValueOnce(booking({ status: "cancelled" }));
    updateOne.mockResolvedValue({ matchedCount: 0 });
    expect(await settlePayment(pay())).toBe("refunded");
  });

  it("ignores a malformed booking id", async () => {
    expect(await settlePayment(pay({ bookingId: "nope" }))).toBe("ignored");
    expect(findById).not.toHaveBeenCalled();
  });
});
