import { Booking } from "@/models/Booking";

/** How long an unpaid booking holds its dates. Also bounds the Stripe session. */
export const HOLD_MINUTES = 30;
/** Sanity bound on rental length, not a business rule. */
export const MAX_RENTAL_DAYS = 365;

const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export type Validation<T> =
  | { ok: true; value: T }
  | { ok: false; error: string; code: string };

export function startOfUtcDay(now: Date): Date {
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

/** Strict YYYY-MM-DD → UTC midnight. Rejects "2026-02-30" and other roll-overs. */
export function parseDateOnly(value: unknown): Date | null {
  if (typeof value !== "string" || !DATE_ONLY.test(value)) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10) === value ? date : null;
}

/**
 * Rental is [start, end): the end date is the return day and is not charged,
 * so a return on day X and a new pickup on day X do not overlap.
 * "Today" is the UTC date; the product targets the UAE (UTC+4), where the
 * local date is never behind UTC.
 */
export function validateBookingDates(
  startRaw: unknown,
  endRaw: unknown,
  now: Date = new Date(),
): Validation<{ startDate: Date; endDate: Date; totalDays: number }> {
  const startDate = parseDateOnly(startRaw);
  const endDate = parseDateOnly(endRaw);
  if (!startDate || !endDate) {
    return {
      ok: false,
      error: "Dates must be valid and formatted as YYYY-MM-DD",
      code: "INVALID_DATES",
    };
  }
  if (startDate < startOfUtcDay(now)) {
    return {
      ok: false,
      error: "Start date cannot be in the past",
      code: "PAST_DATE",
    };
  }
  if (endDate <= startDate) {
    return {
      ok: false,
      error: "End date must be after start date",
      code: "INVALID_DATE_RANGE",
    };
  }
  const totalDays = Math.round((endDate.getTime() - startDate.getTime()) / DAY_MS);
  if (totalDays > MAX_RENTAL_DAYS) {
    return {
      ok: false,
      error: `Rentals cannot exceed ${MAX_RENTAL_DAYS} days`,
      code: "RANGE_TOO_LONG",
    };
  }
  return { ok: true, value: { startDate, endDate, totalDays } };
}

/** Whole-day count between two stored booking dates. */
export function daysBetween(start: Date, end: Date): number {
  return Math.round((end.getTime() - start.getTime()) / DAY_MS);
}

/** Price in AED from the database rate. Returns null for an unusable rate. */
export function computeTotalPrice(
  totalDays: number,
  pricePerDay: unknown,
): number | null {
  if (
    typeof pricePerDay !== "number" ||
    !Number.isFinite(pricePerDay) ||
    pricePerDay <= 0 ||
    !Number.isInteger(totalDays) ||
    totalDays <= 0
  ) {
    return null;
  }
  return Math.round(totalDays * pricePerDay * 100) / 100;
}

export function sameAmount(a: number, b: number): boolean {
  return Math.round(a * 100) === Math.round(b * 100);
}

export function holdExpiry(from: Date, minutes: number = HOLD_MINUTES): Date {
  return new Date(from.getTime() + minutes * 60 * 1000);
}

interface ConflictOptions {
  /** Ignore this booking (used when re-checking a booking against others). */
  excludeId?: unknown;
  /** Only count bookings created before this id (race tie-break). */
  beforeId?: unknown;
}

/**
 * Bookings that block a vehicle for [startDate, endDate):
 *  - overlapping and not cancelled, AND one of:
 *  - confirmed or paid (permanent), or
 *  - a pending hold that has not expired (`expiresAt` in the future), or
 *  - a legacy pending booking with no `expiresAt` created within the hold window.
 * Expired pending bookings stay in the database as history; they simply stop
 * matching this filter. Nothing is deleted or rewritten.
 */
export function buildBlockingFilter(
  vehicleId: unknown,
  startDate: Date,
  endDate: Date,
  now: Date,
  options: ConflictOptions = {},
) {
  const legacyCutoff = new Date(now.getTime() - HOLD_MINUTES * 60 * 1000);
  const filter: Record<string, unknown> = {
    vehicleId,
    status: { $ne: "cancelled" },
    startDate: { $lt: endDate },
    endDate: { $gt: startDate },
    $or: [
      { status: "confirmed" },
      { paymentStatus: "paid" },
      { expiresAt: { $gt: now } },
      { expiresAt: { $exists: false }, createdAt: { $gt: legacyCutoff } },
    ],
  };
  const id: Record<string, unknown> = {};
  if (options.excludeId !== undefined) id.$ne = options.excludeId;
  if (options.beforeId !== undefined) id.$lt = options.beforeId;
  if (Object.keys(id).length > 0) filter._id = id;
  return filter;
}

export async function hasBlockingBooking(
  vehicleId: unknown,
  startDate: Date,
  endDate: Date,
  now: Date,
  options: ConflictOptions = {},
): Promise<boolean> {
  const hit = await Booking.exists(
    buildBlockingFilter(vehicleId, startDate, endDate, now, options),
  );
  return Boolean(hit);
}
