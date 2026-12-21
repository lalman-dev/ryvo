import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { connectDB } from "@/lib/db";
import { Booking } from "@/models/Booking";
import { getRequestUserId } from "@/lib/mobile-auth";
import { apiError, OBJECT_ID_PATTERN } from "@/lib/http";
import {
  computeTotalPrice,
  daysBetween,
  hasBlockingBooking,
  HOLD_MINUTES,
  holdExpiry,
  sameAmount,
  startOfUtcDay,
} from "@/lib/booking";

// Stripe requires a session to live at least 30 minutes; one extra minute
// keeps us safely above that despite clock drift.
const SESSION_MINUTES = HOLD_MINUTES + 1;

export async function POST(req: NextRequest) {
  try {
    const userId = await getRequestUserId(req);
    if (!userId) {
      return apiError(401, "Unauthorised", "UNAUTHORISED");
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return apiError(400, "Request body must be valid JSON", "INVALID_JSON");
    }
    // Only bookingId is read. Any amount in the body is ignored.
    const bookingId =
      typeof body === "object" && body !== null
        ? (body as Record<string, unknown>).bookingId
        : undefined;
    if (typeof bookingId !== "string" || !OBJECT_ID_PATTERN.test(bookingId)) {
      return apiError(400, "A valid bookingId is required", "INVALID_BOOKING_ID");
    }

    await connectDB();
    const booking = await Booking.findById(bookingId).populate("vehicleId");
    if (!booking) {
      return apiError(404, "Booking not found", "BOOKING_NOT_FOUND");
    }
    if (booking.userId !== userId) {
      return apiError(403, "Unauthorised", "FORBIDDEN");
    }
    if (booking.paymentStatus === "paid") {
      return apiError(400, "Booking is already paid", "ALREADY_PAID");
    }
    if (booking.status === "cancelled") {
      return apiError(409, "This booking has been cancelled", "BOOKING_CANCELLED");
    }

    const vehicle = booking.vehicleId;
    if (!vehicle || !vehicle.available) {
      return apiError(
        409,
        "This vehicle is not available for booking",
        "VEHICLE_UNAVAILABLE",
      );
    }

    const now = new Date();
    if (booking.startDate < startOfUtcDay(now)) {
      return apiError(409, "Booking dates are in the past", "PAST_DATE");
    }

    // The stored amount must match what the server would charge for the
    // stored dates at the vehicle's current rate. This also rejects any
    // legacy booking that was created with a client-supplied price.
    const expected = computeTotalPrice(
      daysBetween(booking.startDate, booking.endDate),
      vehicle.pricePerDay,
    );
    if (
      expected === null ||
      booking.totalDays !== daysBetween(booking.startDate, booking.endDate) ||
      !sameAmount(booking.totalPrice, expected)
    ) {
      return apiError(
        409,
        "This booking's price is out of date. Please create a new booking.",
        "PRICE_MISMATCH",
      );
    }

    // The hold may have lapsed since creation: make sure nobody else has
    // taken the dates, then extend the hold to cover the payment session.
    if (
      await hasBlockingBooking(vehicle._id, booking.startDate, booking.endDate, now, {
        excludeId: booking._id,
      })
    ) {
      return apiError(
        409,
        "This vehicle is no longer available for the selected dates",
        "DATES_UNAVAILABLE",
      );
    }
    // Reuse a still-open session so one booking never has two payable sessions.
    if (booking.stripeSessionId) {
      try {
        const existing = await stripe.checkout.sessions.retrieve(
          booking.stripeSessionId,
        );
        if (existing.status === "open" && existing.url) {
          return NextResponse.json({ url: existing.url });
        }
      } catch {
        /* unknown or expired session: create a fresh one */
      }
    }
    const sessionExpiresAt = Math.floor(now.getTime() / 1000) + SESSION_MINUTES * 60;
    booking.expiresAt = holdExpiry(new Date(sessionExpiresAt * 1000), 1);
    booking.paymentStatus = "pending";
    await booking.save();

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const vehicleName = vehicle.name || "Vehicle";

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      payment_method_types: ["card"],
      expires_at: sessionExpiresAt,
      line_items: [
        {
          price_data: {
            currency: "aed",
            product_data: {
              name: `${vehicleName} — ${booking.totalDays} day${booking.totalDays > 1 ? "s" : ""}`,
            },
            unit_amount: Math.round(booking.totalPrice * 100),
          },
          quantity: 1,
        },
      ],
      success_url: `${appUrl}/bookings/${booking._id}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/vehicles/${vehicle._id || ""}`,
      metadata: { bookingId: booking._id.toString() },
    });

    booking.stripeSessionId = checkoutSession.id;
    await booking.save();

    return NextResponse.json({ url: checkoutSession.url });
  } catch (error) {
    console.error("Checkout session error:", error);
    return apiError(500, "Failed to start checkout", "INTERNAL_ERROR");
  }
}
