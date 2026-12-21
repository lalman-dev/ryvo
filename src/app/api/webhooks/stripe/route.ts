import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { connectDB } from "@/lib/db";
import { Booking } from "@/models/Booking";
import { hasBlockingBooking } from "@/lib/booking";

export async function POST(req: NextRequest) {
  const body = await req.text();
  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const bookingId = session.metadata?.bookingId;
    if (bookingId) {
      await connectDB();
      await Booking.findByIdAndUpdate(bookingId, {
        paymentStatus: "paid",
        status: "confirmed",
      });
    }
  }

  if (event.type === "checkout.session.expired") {
    const session = event.data.object as Stripe.Checkout.Session;
    const bookingId = session.metadata?.bookingId;
    if (bookingId) {
      await connectDB();
      await Booking.findByIdAndUpdate(bookingId, { paymentStatus: "failed" });
    }
  }

  if (event.type === "payment_intent.succeeded") {
    const intent = event.data.object as Stripe.PaymentIntent;
    const bookingId = intent.metadata?.bookingId;
    if (bookingId) {
      await connectDB();
      const booking = await Booking.findById(bookingId);
      // Verify the server-created intent against the booking and re-check the
      // date range: a customer may have left PaymentSheet open beyond the hold.
      const amountMatches = booking && intent.currency === "aed" && intent.amount_received === Math.round(booking.totalPrice * 100);
      const datesStillFree = booking && booking.status !== "cancelled" && !(await hasBlockingBooking(
        booking.vehicleId, booking.startDate, booking.endDate, new Date(), { excludeId: booking._id },
      ));
      if (booking && amountMatches && datesStillFree) {
        const result = await Booking.updateOne(
          { _id: bookingId, stripePaymentIntentId: intent.id, paymentStatus: { $ne: "paid" }, status: { $ne: "cancelled" } },
          { $set: { paymentStatus: "paid", status: "confirmed" } },
        );
        if (result.matchedCount === 0) {
          const latest = await Booking.findById(bookingId);
          if (!(latest?.paymentStatus === "paid" && latest.stripePaymentIntentId === intent.id)) {
            await stripe.refunds.create({ payment_intent: intent.id }, { idempotencyKey: `ryvo-refund-${intent.id}` });
          }
        }
      } else if (!(booking?.paymentStatus === "paid" && booking.stripePaymentIntentId === intent.id)) {
        console.error("Refunding unmatched or no-longer-available mobile PaymentIntent", intent.id, bookingId);
        await stripe.refunds.create({ payment_intent: intent.id }, { idempotencyKey: `ryvo-refund-${intent.id}` });
      }
    }
  }

  if (event.type === "payment_intent.payment_failed") {
    const intent = event.data.object as Stripe.PaymentIntent;
    const bookingId = intent.metadata?.bookingId;
    if (bookingId) {
      await connectDB();
      await Booking.updateOne(
        { _id: bookingId, stripePaymentIntentId: intent.id, paymentStatus: { $ne: "paid" } },
        { $set: { paymentStatus: "failed" } },
      );
    }
  }

  return NextResponse.json({ received: true });
}
