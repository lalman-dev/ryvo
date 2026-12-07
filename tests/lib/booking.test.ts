import { describe, it, expect } from "vitest";
import {
  buildBlockingFilter,
  computeTotalPrice,
  daysBetween,
  holdExpiry,
  parseDateOnly,
  sameAmount,
  validateBookingDates,
} from "@/lib/booking";

const NOW = new Date("2026-11-01T22:30:00.000Z");

describe("parseDateOnly", () => {
  it("accepts real calendar dates only", () => {
    expect(parseDateOnly("2028-02-29")?.toISOString()).toBe("2028-02-29T00:00:00.000Z");
    for (const bad of ["2026-02-30", "2026-13-01", "2026-1-1", "2026-12-01T00:00:00Z", "", null, 5, undefined]) {
      expect(parseDateOnly(bad)).toBeNull();
    }
  });
});

describe("validateBookingDates", () => {
  it("computes whole days from the dates", () => {
    const r = validateBookingDates("2026-12-01", "2026-12-08", NOW);
    expect(r).toMatchObject({ ok: true, value: { totalDays: 7 } });
  });

  it("allows starting today (UTC) but not yesterday", () => {
    expect(validateBookingDates("2026-11-01", "2026-11-02", NOW).ok).toBe(true);
    expect(validateBookingDates("2026-10-31", "2026-11-02", NOW)).toMatchObject({ ok: false, code: "PAST_DATE" });
  });

  it("rejects end on or before start", () => {
    expect(validateBookingDates("2026-12-05", "2026-12-05", NOW)).toMatchObject({ ok: false, code: "INVALID_DATE_RANGE" });
    expect(validateBookingDates("2026-12-05", "2026-12-01", NOW)).toMatchObject({ ok: false, code: "INVALID_DATE_RANGE" });
  });

  it("counts days correctly across a month end", () => {
    expect(daysBetween(new Date("2026-12-30T00:00:00Z"), new Date("2027-01-02T00:00:00Z"))).toBe(3);
  });
});

describe("computeTotalPrice", () => {
  it("multiplies days by the rate", () => {
    expect(computeTotalPrice(3, 150)).toBe(450);
    expect(computeTotalPrice(3, 19.99)).toBe(59.97);
  });

  it("rejects unusable values", () => {
    for (const rate of [0, -1, NaN, Infinity, "150", null, undefined]) {
      expect(computeTotalPrice(2, rate)).toBeNull();
    }
    expect(computeTotalPrice(0, 100)).toBeNull();
    expect(computeTotalPrice(1.5, 100)).toBeNull();
  });

  it("compares amounts in cents", () => {
    expect(sameAmount(3 * 19.99, 59.97)).toBe(true);
    expect(sameAmount(59.97, 59.98)).toBe(false);
  });
});

describe("buildBlockingFilter", () => {
  const start = new Date("2026-12-01T00:00:00Z");
  const end = new Date("2026-12-03T00:00:00Z");

  it("treats [start, end) as half-open and ignores cancelled bookings", () => {
    const f = buildBlockingFilter("v1", start, end, NOW);
    expect(f.startDate).toEqual({ $lt: end });
    expect(f.endDate).toEqual({ $gt: start });
    expect(f.status).toEqual({ $ne: "cancelled" });
    expect(f._id).toBeUndefined();
  });

  it("lets expired pending holds stop blocking, including legacy rows without expiresAt", () => {
    const f = buildBlockingFilter("v1", start, end, NOW);
    expect(f.$or).toEqual([
      { status: "confirmed" },
      { paymentStatus: "paid" },
      { expiresAt: { $gt: NOW } },
      { expiresAt: { $exists: false }, createdAt: { $gt: new Date("2026-11-01T22:00:00.000Z") } },
    ]);
  });

  it("supports exclude and tie-break ids", () => {
    expect(buildBlockingFilter("v1", start, end, NOW, { excludeId: "a" })._id).toEqual({ $ne: "a" });
    expect(buildBlockingFilter("v1", start, end, NOW, { beforeId: "b" })._id).toEqual({ $lt: "b" });
  });
});

describe("holdExpiry", () => {
  it("adds the hold window", () => {
    expect(holdExpiry(NOW).toISOString()).toBe("2026-11-01T23:00:00.000Z");
  });
});
