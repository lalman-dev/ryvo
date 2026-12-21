import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { connectDB } from "@/lib/db";
import { Booking } from "@/models/Booking";
import { getRequestUserId } from "@/lib/mobile-auth";
import { apiError, OBJECT_ID_PATTERN } from "@/lib/http";
import { computeTotalPrice, daysBetween, hasBlockingBooking, holdExpiry, sameAmount, HOLD_MINUTES, startOfUtcDay } from "@/lib/booking";

export async function POST(request: NextRequest) {
  try {
    const userId = await getRequestUserId(request);
    if (!userId) return apiError(401, "Unauthorised", "UNAUTHORISED");
    const body = await request.json().catch(() => null) as { bookingId?: unknown } | null;
    if (!body || typeof body.bookingId !== "string" || !OBJECT_ID_PATTERN.test(body.bookingId)) return apiError(400, "A valid bookingId is required", "INVALID_BOOKING_ID");
    await connectDB();
    const booking = await Booking.findById(body.bookingId).populate("vehicleId");
    if (!booking) return apiError(404, "Booking not found", "BOOKING_NOT_FOUND");
    if (booking.userId !== userId) return apiError(403, "Forbidden", "FORBIDDEN");
    if (booking.paymentStatus === "paid") return apiError(409, "Booking is already paid", "ALREADY_PAID");
    if (booking.status === "cancelled") return apiError(409, "Booking has been cancelled", "BOOKING_CANCELLED");
    const vehicle = booking.vehicleId;
    if (!vehicle || !vehicle.available) return apiError(409, "Vehicle is unavailable", "VEHICLE_UNAVAILABLE");
    const now = new Date();
    const days = daysBetween(booking.startDate, booking.endDate);
    const expected = computeTotalPrice(days, vehicle.pricePerDay);
    if (booking.startDate < startOfUtcDay(now) || expected === null || booking.totalDays !== days || !sameAmount(booking.totalPrice, expected)) return apiError(409, "Booking dates or price are no longer valid. Please create a new booking.", "BOOKING_INVALID");
    if (await hasBlockingBooking(vehicle._id, booking.startDate, booking.endDate, now, { excludeId: booking._id })) return apiError(409, "Dates are no longer available", "DATES_UNAVAILABLE");

    const expiresAt = holdExpiry(now, HOLD_MINUTES);
    booking.expiresAt = expiresAt;
    await booking.save();
    const intent = await stripe.paymentIntents.create({
      amount: Math.round(booking.totalPrice * 100),
      currency: "aed",
      automatic_payment_methods: { enabled: true },
      metadata: { bookingId: booking._id.toString(), userId },
      description: `${vehicle.name} rental — ${booking.totalDays} day${booking.totalDays === 1 ? "" : "s"}`,
    }, { idempotencyKey: `ryvo-mobile-booking-${booking._id.toString()}` });
    booking.stripePaymentIntentId = intent.id;
    await booking.save();
    return NextResponse.json({ paymentIntentClientSecret: intent.client_secret, publishableKey: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY, amount: booking.totalPrice, currency: "AED" });
  } catch (error) {
    console.error("MOBILE PAYMENT INTENT ERROR", error);
    return apiError(500, "Unable to start payment", "PAYMENT_INTENT_ERROR");
  }
}
