import { stripe } from "@/lib/stripe";
import { Booking } from "@/models/Booking";
import { hasBlockingBooking } from "@/lib/booking";
import { OBJECT_ID_PATTERN } from "@/lib/http";

export type SettleResult = "confirmed" | "already_paid" | "refunded" | "ignored";

interface SettleInput {
  bookingId: string;
  paymentIntentId: string;
  amountMinor: number;
  currency: string;
  /** Mobile flow: the intent must be the one stored on the booking. */
  requireStoredIntent?: boolean;
  now?: Date;
}

export const refundPayment = (paymentIntentId: string) =>
  stripe.refunds.create(
    { payment_intent: paymentIntentId },
    { idempotencyKey: `ryvo-refund-${paymentIntentId}` },
  );

/**
 * Single place where a successful Stripe payment becomes a confirmed booking.
 * Used by both the web (Checkout) and mobile (PaymentIntent) flows. A payment
 * that cannot be applied (cancelled booking, wrong amount, dates taken,
 * duplicate payment) is refunded, never silently kept.
 */
export async function settlePayment(input: SettleInput): Promise<SettleResult> {
  const { bookingId, paymentIntentId, amountMinor, currency } = input;
  if (!OBJECT_ID_PATTERN.test(bookingId)) return "ignored";

  const now = input.now ?? new Date();
  const booking = await Booking.findById(bookingId);
  if (
    booking?.paymentStatus === "paid" &&
    booking.stripePaymentIntentId === paymentIntentId
  ) {
    return "already_paid";
  }

  const payable =
    !!booking &&
    (!input.requireStoredIntent ||
      booking.stripePaymentIntentId === paymentIntentId) &&
    booking.paymentStatus !== "paid" &&
    booking.status !== "cancelled" &&
    currency.toLowerCase() === "aed" &&
    amountMinor === Math.round(booking.totalPrice * 100) &&
    !(await hasBlockingBooking(
      booking.vehicleId,
      booking.startDate,
      booking.endDate,
      now,
      { excludeId: booking._id },
    ));

  if (payable) {
    // Atomic guard: only one payment can flip an unpaid, uncancelled booking.
    const result = await Booking.updateOne(
      {
        _id: booking._id,
        paymentStatus: { $ne: "paid" },
        status: { $ne: "cancelled" },
      },
      {
        $set: {
          paymentStatus: "paid",
          status: "confirmed",
          stripePaymentIntentId: paymentIntentId,
        },
      },
    );
    if (result.matchedCount === 1) return "confirmed";
    const latest = await Booking.findById(bookingId);
    if (
      latest?.paymentStatus === "paid" &&
      latest.stripePaymentIntentId === paymentIntentId
    ) {
      return "already_paid";
    }
  }

  console.error("Refunding payment that cannot be applied", {
    bookingId,
    paymentIntentId,
  });
  await refundPayment(paymentIntentId);
  return "refunded";
}
