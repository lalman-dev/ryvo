import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { connectDB } from "@/lib/db";
import { Booking } from "@/models/Booking";
import { getRequestUserId } from "@/lib/mobile-auth";
import { apiError, OBJECT_ID_PATTERN } from "@/lib/http";
import { startOfUtcDay } from "@/lib/booking";
import { refundPayment } from "@/lib/payments";

async function paymentIntentFor(booking: {
  stripePaymentIntentId?: string;
  stripeSessionId?: string;
}): Promise<string | null> {
  if (booking.stripePaymentIntentId) return booking.stripePaymentIntentId;
  if (!booking.stripeSessionId) return null;
  const session = await stripe.checkout.sessions.retrieve(booking.stripeSessionId);
  const pi = session.payment_intent;
  return typeof pi === "string" ? pi : (pi?.id ?? null);
}

/** Stop an unpaid checkout/intent so it cannot be paid after cancelling. */
async function closeOpenPayment(booking: {
  stripePaymentIntentId?: string;
  stripeSessionId?: string;
}) {
  try {
    if (booking.stripeSessionId) {
      await stripe.checkout.sessions.expire(booking.stripeSessionId);
    }
  } catch {
    /* session already completed or expired */
  }
  try {
    if (booking.stripePaymentIntentId) {
      await stripe.paymentIntents.cancel(booking.stripePaymentIntentId);
    }
  } catch {
    /* intent already settled or cancelled */
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const userId = await getRequestUserId(req);
    if (!userId) return apiError(401, "Unauthorised", "UNAUTHORISED");

    const { id } = await params;
    if (!OBJECT_ID_PATTERN.test(id)) {
      return apiError(400, "Invalid booking id", "INVALID_BOOKING_ID");
    }

    await connectDB();
    const booking = await Booking.findById(id);
    if (!booking) return apiError(404, "Booking not found", "BOOKING_NOT_FOUND");
    if (booking.userId !== userId) return apiError(403, "Forbidden", "FORBIDDEN");
    if (booking.status === "cancelled") {
      return apiError(409, "Booking is already cancelled", "ALREADY_CANCELLED");
    }

    const paid = booking.paymentStatus === "paid";
    if (paid) {
      if (booking.startDate <= startOfUtcDay(new Date())) {
        return apiError(
          409,
          "A rental that has started can no longer be cancelled online",
          "RENTAL_STARTED",
        );
      }
      const paymentIntentId = await paymentIntentFor(booking);
      if (!paymentIntentId) {
        return apiError(
          409,
          "Payment reference missing. Please contact support.",
          "NO_PAYMENT_REFERENCE",
        );
      }
      // Refund first: the idempotency key makes a retry after a failed
      // database update safe.
      await refundPayment(paymentIntentId);
    } else {
      await closeOpenPayment(booking);
    }

    const updated = await Booking.findOneAndUpdate(
      { _id: booking._id, status: { $ne: "cancelled" } },
      { $set: { status: "cancelled", ...(paid ? { paymentStatus: "refunded" } : {}) } },
      { new: true },
    );
    if (!updated) {
      return apiError(409, "Booking is already cancelled", "ALREADY_CANCELLED");
    }
    return NextResponse.json({ booking: updated });
  } catch (error) {
    console.error("BOOKING CANCEL ERROR:", error);
    return apiError(500, "Failed to cancel booking", "INTERNAL_ERROR");
  }
}
