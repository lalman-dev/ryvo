import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { constructEvent, eventCreate, eventDelete, settle } = vi.hoisted(() => ({
  constructEvent: vi.fn(), eventCreate: vi.fn(), eventDelete: vi.fn(), settle: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ connectDB: vi.fn() }));
vi.mock("@/lib/stripe", () => ({ stripe: { webhooks: { constructEvent } } }));
vi.mock("@/models/Booking", () => ({ Booking: { updateOne: vi.fn() } }));
vi.mock("@/models/StripeEvent", () => ({ StripeEvent: { create: eventCreate, deleteOne: eventDelete } }));
vi.mock("@/lib/payments", () => ({ settlePayment: settle }));

import { POST } from "@/app/api/webhooks/stripe/route";

const req = (signature: string | null = "sig") =>
  new NextRequest("http://localhost/api/webhooks/stripe", {
    method: "POST", body: "{}", headers: signature ? { "stripe-signature": signature } : {},
  });
const completed = {
  id: "evt_1", type: "checkout.session.completed",
  data: { object: { metadata: { bookingId: "a".repeat(24) }, payment_intent: "pi_1", payment_status: "paid", amount_total: 10000, currency: "aed" } },
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_test");
  constructEvent.mockReturnValue(completed);
});

describe("POST /api/webhooks/stripe", () => {
  it("rejects a missing or invalid signature", async () => {
    expect((await POST(req(null))).status).toBe(400);
    constructEvent.mockImplementation(() => { throw new Error("bad"); });
    expect((await POST(req())).status).toBe(400);
  });

  it("settles the payment once", async () => {
    eventCreate.mockResolvedValue({});
    expect((await POST(req())).status).toBe(200);
    expect(settle).toHaveBeenCalledWith({ bookingId: "a".repeat(24), paymentIntentId: "pi_1", amountMinor: 10000, currency: "aed" });
  });

  it("skips a retried event it already processed", async () => {
    eventCreate.mockRejectedValue({ code: 11000 });
    const res = await POST(req());
    expect(res.status).toBe(200);
    expect(settle).not.toHaveBeenCalled();
  });

  it("releases the event claim and returns 500 when handling fails", async () => {
    eventCreate.mockResolvedValue({});
    settle.mockRejectedValue(new Error("db down"));
    expect((await POST(req())).status).toBe(500);
    expect(eventDelete).toHaveBeenCalledWith({ _id: "evt_1" });
  });
});
