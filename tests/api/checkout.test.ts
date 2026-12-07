import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

const { auth, findById, exists, sessionsCreate } = vi.hoisted(() => ({
  auth: vi.fn(),
  findById: vi.fn(),
  exists: vi.fn(),
  sessionsCreate: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ connectDB: vi.fn() }));
vi.mock("@/lib/auth", () => ({ auth }));
vi.mock("@/lib/stripe", () => ({ stripe: { checkout: { sessions: { create: sessionsCreate } } } }));
vi.mock("@/models/Booking", () => ({
  Booking: { findById: () => ({ populate: findById }), exists },
}));

import { POST } from "@/app/api/checkout/route";

const NOW = new Date("2026-11-01T10:00:00.000Z");
const BOOKING_ID = "64b0000000000000000000b1";

const req = (body: unknown) =>
  new NextRequest("http://localhost/api/checkout", { method: "POST", body: JSON.stringify(body) });

const makeBooking = (overrides: Record<string, unknown> = {}) => ({
  _id: { toString: () => BOOKING_ID },
  userId: "u1",
  status: "pending",
  paymentStatus: "pending",
  startDate: new Date("2026-12-01T00:00:00.000Z"),
  endDate: new Date("2026-12-03T00:00:00.000Z"),
  totalDays: 2,
  totalPrice: 400,
  vehicleId: { _id: "v1", name: "Audi A4", pricePerDay: 200, available: true },
  save: vi.fn(),
  ...overrides,
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  for (const m of [auth, findById, exists, sessionsCreate]) m.mockReset();
  auth.mockResolvedValue({ user: { id: "u1" } });
  exists.mockResolvedValue(null);
});
afterEach(() => vi.useRealTimers());

const expectRejected = async (booking: unknown, body: unknown, status: number, code: string) => {
  findById.mockResolvedValue(booking);
  const res = await POST(req(body));
  expect(res.status).toBe(status);
  expect((await res.json()).code).toBe(code);
  expect(sessionsCreate).not.toHaveBeenCalled();
};

describe("POST /api/checkout", () => {
  it("requires authentication", async () => {
    auth.mockResolvedValue(null);
    expect((await POST(req({ bookingId: BOOKING_ID }))).status).toBe(401);
  });

  it("rejects an invalid bookingId", async () => {
    expect((await POST(req({ bookingId: "b1" }))).status).toBe(400);
    expect((await POST(req({}))).status).toBe(400);
  });

  it("returns 404 for an unknown booking", async () => {
    await expectRejected(null, { bookingId: BOOKING_ID }, 404, "BOOKING_NOT_FOUND");
  });

  it("blocks paying for someone else's booking", async () => {
    await expectRejected(makeBooking({ userId: "u2" }), { bookingId: BOOKING_ID }, 403, "FORBIDDEN");
  });

  it("blocks paying twice", async () => {
    await expectRejected(makeBooking({ paymentStatus: "paid" }), { bookingId: BOOKING_ID }, 400, "ALREADY_PAID");
  });

  it("blocks paying for a cancelled booking", async () => {
    await expectRejected(makeBooking({ status: "cancelled" }), { bookingId: BOOKING_ID }, 409, "BOOKING_CANCELLED");
  });

  it("blocks bookings whose start date is now in the past", async () => {
    const booking = makeBooking({
      startDate: new Date("2026-10-30T00:00:00.000Z"),
      endDate: new Date("2026-11-01T00:00:00.000Z"),
    });
    await expectRejected(booking, { bookingId: BOOKING_ID }, 409, "PAST_DATE");
  });

  it("charges the database amount, not any amount sent by the client", async () => {
    const booking = makeBooking();
    findById.mockResolvedValue(booking);
    sessionsCreate.mockResolvedValue({ id: "cs_1", url: "https://stripe.test/pay" });
    const res = await POST(req({ bookingId: BOOKING_ID, totalPrice: 1, amount: 1, unit_amount: 100 }));
    expect(res.status).toBe(200);
    const args = sessionsCreate.mock.calls[0][0];
    expect(args.line_items[0].price_data.currency).toBe("aed");
    expect(args.line_items[0].price_data.unit_amount).toBe(40000);
    expect(args.metadata).toEqual({ bookingId: BOOKING_ID });
    expect(booking.save).toHaveBeenCalled();
  });

  it("refuses a booking whose stored price no longer matches the server price", async () => {
    // e.g. a legacy booking created with a client-supplied total
    await expectRejected(makeBooking({ totalPrice: 1 }), { bookingId: BOOKING_ID }, 409, "PRICE_MISMATCH");
    await expectRejected(makeBooking({ totalDays: 9 }), { bookingId: BOOKING_ID }, 409, "PRICE_MISMATCH");
  });

  it("refuses when the vehicle is gone or unavailable", async () => {
    await expectRejected(makeBooking({ vehicleId: null }), { bookingId: BOOKING_ID }, 409, "VEHICLE_UNAVAILABLE");
    const unavailable = makeBooking({ vehicleId: { _id: "v1", pricePerDay: 200, available: false } });
    await expectRejected(unavailable, { bookingId: BOOKING_ID }, 409, "VEHICLE_UNAVAILABLE");
  });

  it("refuses an expired hold whose dates were taken by someone else", async () => {
    exists.mockResolvedValue({ _id: "other" });
    const expired = makeBooking({ expiresAt: new Date("2026-11-01T09:00:00.000Z") });
    await expectRejected(expired, { bookingId: BOOKING_ID }, 409, "DATES_UNAVAILABLE");
    expect(exists.mock.calls[0][0]._id).toEqual({ $ne: expired._id });
  });

  it("extends an expired hold when the dates are still free, and bounds the Stripe session", async () => {
    const expired = makeBooking({ expiresAt: new Date("2026-11-01T09:00:00.000Z") }) as ReturnType<
      typeof makeBooking
    > & { expiresAt: Date };
    findById.mockResolvedValue(expired);
    sessionsCreate.mockResolvedValue({ id: "cs_2", url: "https://stripe.test/pay" });
    expect((await POST(req({ bookingId: BOOKING_ID }))).status).toBe(200);
    const sessionExpiry = sessionsCreate.mock.calls[0][0].expires_at;
    expect(sessionExpiry).toBe(Math.floor(NOW.getTime() / 1000) + 31 * 60);
    expect(expired.expiresAt.getTime()).toBe((sessionExpiry + 60) * 1000);
    expect(expired.save).toHaveBeenCalledTimes(2);
  });

  it("does not leak internal errors", async () => {
    findById.mockRejectedValue(new Error("mongodb://user:secret@host exploded"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await POST(req({ bookingId: BOOKING_ID }));
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("secret");
  });
});
