import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

const { auth, findById, create, exists, updateOne, vehicleFindById, findOneAndUpdate, refundsCreate } = vi.hoisted(
  () => ({
    auth: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    exists: vi.fn(),
    updateOne: vi.fn(),
    vehicleFindById: vi.fn(),
    findOneAndUpdate: vi.fn(),
    refundsCreate: vi.fn(),
  }),
);

vi.mock("@/lib/db", () => ({ connectDB: vi.fn() }));
vi.mock("@/lib/stripe", () => ({
  stripe: {
    refunds: { create: refundsCreate },
    checkout: { sessions: { expire: vi.fn(), retrieve: vi.fn() } },
    paymentIntents: { cancel: vi.fn() },
  },
}));
vi.mock("@/lib/auth", () => ({ auth }));
vi.mock("@/models/Booking", () => ({
  Booking: { findById, create, exists, updateOne, findOneAndUpdate },
}));
vi.mock("@/models/Vehicle", () => ({
  Vehicle: { findById: (id: string) => ({ lean: () => vehicleFindById(id) }) },
}));

import { POST } from "@/app/api/bookings/route";
import { PATCH } from "@/app/api/bookings/[id]/route";

const NOW = new Date("2026-11-01T10:00:00.000Z");
const VEHICLE_ID = "64b000000000000000000001";
const validBody = {
  vehicleId: VEHICLE_ID,
  startDate: "2026-12-01",
  endDate: "2026-12-03",
  pickupLocation: "Dubai Marina",
};

const post = (body: unknown) =>
  new NextRequest("http://localhost/api/bookings", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
const patch = () => new NextRequest("http://localhost/api/bookings/b1", { method: "PATCH" });
const ctx = { params: Promise.resolve({ id: "64b0000000000000000000b1" }) };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  for (const m of [auth, findById, create, exists, updateOne, vehicleFindById]) m.mockReset();
  auth.mockResolvedValue({ user: { id: "u1" } });
  vehicleFindById.mockResolvedValue({ _id: VEHICLE_ID, pricePerDay: 200, available: true });
  exists.mockResolvedValue(null);
  create.mockImplementation(async (doc) => ({ _id: "b-new", ...doc }));
});
afterEach(() => vi.useRealTimers());

const rejected = async (body: unknown, status: number, code: string) => {
  const res = await POST(post(body));
  expect(res.status).toBe(status);
  expect((await res.json()).code).toBe(code);
  expect(create).not.toHaveBeenCalled();
};

describe("POST /api/bookings", () => {
  it("requires authentication", async () => {
    auth.mockResolvedValue(null);
    expect((await POST(post({}))).status).toBe(401);
  });

  it("rejects malformed JSON and missing fields", async () => {
    await rejected("{nope", 400, "INVALID_JSON");
    await rejected({ vehicleId: VEHICLE_ID }, 400, "INVALID_PICKUP_LOCATION");
    await rejected({ vehicleId: VEHICLE_ID, pickupLocation: "Dubai Marina" }, 400, "INVALID_DATES");
    await rejected({ ...validBody, pickupLocation: "   " }, 400, "INVALID_PICKUP_LOCATION");
    await rejected({ ...validBody, vehicleId: "v1" }, 400, "INVALID_VEHICLE_ID");
  });

  it("rejects invalid date ranges", async () => {
    await rejected({ ...validBody, endDate: "2026-11-30" }, 400, "INVALID_DATE_RANGE");
    await rejected({ ...validBody, endDate: validBody.startDate }, 400, "INVALID_DATE_RANGE");
    await rejected({ ...validBody, startDate: "2026-10-31", endDate: "2026-11-05" }, 400, "PAST_DATE");
    await rejected({ ...validBody, startDate: "2026-02-30" }, 400, "INVALID_DATES");
    await rejected({ ...validBody, startDate: "not-a-date" }, 400, "INVALID_DATES");
    await rejected({ ...validBody, startDate: 20261201 }, 400, "INVALID_DATES");
    await rejected({ ...validBody, endDate: "2028-12-03" }, 400, "RANGE_TOO_LONG");
  });

  it("returns 404 for a missing vehicle", async () => {
    vehicleFindById.mockResolvedValue(null);
    await rejected(validBody, 404, "VEHICLE_NOT_FOUND");
  });

  it("returns 409 for an unavailable vehicle or unusable price", async () => {
    vehicleFindById.mockResolvedValue({ pricePerDay: 200, available: false });
    await rejected(validBody, 409, "VEHICLE_UNAVAILABLE");
    vehicleFindById.mockResolvedValue({ pricePerDay: -5, available: true });
    await rejected(validBody, 409, "VEHICLE_UNAVAILABLE");
  });

  it("prices the booking on the server from the vehicle's pricePerDay", async () => {
    const res = await POST(post(validBody));
    expect(res.status).toBe(201);
    expect(create.mock.calls[0][0]).toMatchObject({
      userId: "u1",
      status: "pending",
      paymentStatus: "pending",
      totalDays: 2,
      totalPrice: 400,
      pickupLocation: "Dubai Marina",
    });
  });

  it("ignores manipulated client totals", async () => {
    const res = await POST(post({ ...validBody, totalDays: 99, totalPrice: 1 }));
    expect(res.status).toBe(201);
    const doc = create.mock.calls[0][0];
    expect(doc.totalDays).toBe(2);
    expect(doc.totalPrice).toBe(400);
  });

  it("gives the booking a 30 minute hold", async () => {
    await POST(post(validBody));
    expect(create.mock.calls[0][0].expiresAt).toEqual(new Date("2026-11-01T10:30:00.000Z"));
  });

  it("rejects dates that overlap an active booking", async () => {
    exists.mockResolvedValue({ _id: "other" });
    await rejected(validBody, 409, "DATES_UNAVAILABLE");
    const filter = exists.mock.calls[0][0];
    expect(filter.startDate).toEqual({ $lt: new Date("2026-12-03T00:00:00.000Z") });
    expect(filter.endDate).toEqual({ $gt: new Date("2026-12-01T00:00:00.000Z") });
    expect(filter.status).toEqual({ $ne: "cancelled" });
  });

  it("only counts unexpired pending holds as blocking", async () => {
    await POST(post(validBody));
    const filter = exists.mock.calls[0][0];
    expect(filter.$or).toContainEqual({ expiresAt: { $gt: NOW } });
    expect(filter.$or).toContainEqual({ status: "confirmed" });
    expect(filter.$or).toContainEqual({ paymentStatus: "paid" });
  });

  it("backs off when a concurrent older booking took the dates", async () => {
    exists.mockResolvedValueOnce(null).mockResolvedValueOnce({ _id: "older" });
    const res = await POST(post(validBody));
    expect(res.status).toBe(409);
    expect((await res.json()).code).toBe("DATES_UNAVAILABLE");
    expect(updateOne).toHaveBeenCalledWith({ _id: "b-new" }, { status: "cancelled" });
    expect(exists.mock.calls[1][0]._id).toEqual({ $lt: "b-new" });
  });

  it("does not leak internal errors", async () => {
    create.mockRejectedValue(new Error("mongodb://user:secret@host exploded"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await POST(post(validBody));
    expect(res.status).toBe(500);
    const text = JSON.stringify(await res.json());
    expect(text).not.toContain("secret");
    expect(text).toContain("INTERNAL_ERROR");
  });
});

describe("PATCH /api/bookings/[id] (cancel)", () => {
  const future = new Date("2099-01-01T00:00:00.000Z");
  const mine = (o: Record<string, unknown> = {}) => ({
    _id: "b1", userId: "u1", status: "pending", paymentStatus: "pending", startDate: future, ...o,
  });

  it("requires authentication", async () => {
    auth.mockResolvedValue(null);
    expect((await PATCH(patch(), ctx)).status).toBe(401);
  });

  it("rejects a malformed booking id", async () => {
    auth.mockResolvedValue({ user: { id: "u1" } });
    const res = await PATCH(patch(), { params: Promise.resolve({ id: "nope" }) });
    expect(res.status).toBe(400);
  });

  it("returns 404 for an unknown booking", async () => {
    auth.mockResolvedValue({ user: { id: "u1" } });
    findById.mockResolvedValue(null);
    expect((await PATCH(patch(), ctx)).status).toBe(404);
  });

  it("refuses to cancel another user's booking", async () => {
    auth.mockResolvedValue({ user: { id: "u1" } });
    findById.mockResolvedValue(mine({ userId: "someone-else" }));
    expect((await PATCH(patch(), ctx)).status).toBe(403);
    expect(findOneAndUpdate).not.toHaveBeenCalled();
  });

  it("cancels an unpaid booking without refunding", async () => {
    auth.mockResolvedValue({ user: { id: "u1" } });
    findById.mockResolvedValue(mine());
    findOneAndUpdate.mockResolvedValue(mine({ status: "cancelled" }));
    expect((await PATCH(patch(), ctx)).status).toBe(200);
    expect(refundsCreate).not.toHaveBeenCalled();
  });

  it("refunds a paid booking before cancelling it", async () => {
    auth.mockResolvedValue({ user: { id: "u1" } });
    findById.mockResolvedValue(mine({ paymentStatus: "paid", stripePaymentIntentId: "pi_1" }));
    findOneAndUpdate.mockResolvedValue(mine({ status: "cancelled", paymentStatus: "refunded" }));
    expect((await PATCH(patch(), ctx)).status).toBe(200);
    expect(refundsCreate).toHaveBeenCalledWith({ payment_intent: "pi_1" }, { idempotencyKey: "ryvo-refund-pi_1" });
  });

  it("does not cancel a paid rental that has already started", async () => {
    auth.mockResolvedValue({ user: { id: "u1" } });
    findById.mockResolvedValue(mine({ paymentStatus: "paid", stripePaymentIntentId: "pi_1", startDate: new Date("2000-01-01") }));
    expect((await PATCH(patch(), ctx)).status).toBe(409);
    expect(refundsCreate).not.toHaveBeenCalled();
  });

  it("rejects cancelling an already cancelled booking", async () => {
    auth.mockResolvedValue({ user: { id: "u1" } });
    findById.mockResolvedValue(mine({ status: "cancelled" }));
    expect((await PATCH(patch(), ctx)).status).toBe(409);
  });
});
