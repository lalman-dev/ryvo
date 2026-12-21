import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { connectDB } from "@/lib/db";
import { Booking } from "@/models/Booking";
import { StripeEvent } from "@/models/StripeEvent";
import { settlePayment } from "@/lib/payments";
import { OBJECT_ID_PATTERN } from "@/lib/http";

const idOf = (value: string | { id: string } | null | undefined) =>
  typeof value === "string" ? value : value?.id;

async function handle(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const bookingId = session.metadata?.bookingId;
      const paymentIntentId = idOf(session.payment_intent);
      if (!bookingId || !paymentIntentId || session.payment_status !== "paid") return;
      await settlePayment({
        bookingId,
        paymentIntentId,
        amountMinor: session.amount_total ?? -1,
        currency: session.currency ?? "",
      });
      return;
    }
    case "checkout.session.expired": {
      const session = event.data.object as Stripe.Checkout.Session;
      const bookingId = session.metadata?.bookingId;
      if (!bookingId || !OBJECT_ID_PATTERN.test(bookingId)) return;
      // Only the booking's latest session may fail it, and never a paid booking.
      await Booking.updateOne(
        { _id: bookingId, stripeSessionId: session.id, paymentStatus: "pending" },
        { $set: { paymentStatus: "failed" } },
      );
      return;
    }
    case "payment_intent.succeeded": {
      const intent = event.data.object as Stripe.PaymentIntent;
      const bookingId = intent.metadata?.bookingId;
      if (!bookingId) return;
      await settlePayment({
        bookingId,
        paymentIntentId: intent.id,
        amountMinor: intent.amount_received,
        currency: intent.currency,
        requireStoredIntent: true,
      });
      return;
    }
    case "payment_intent.payment_failed": {
      const intent = event.data.object as Stripe.PaymentIntent;
      const bookingId = intent.metadata?.bookingId;
      if (!bookingId || !OBJECT_ID_PATTERN.test(bookingId)) return;
      await Booking.updateOne(
        { _id: bookingId, stripePaymentIntentId: intent.id, paymentStatus: "pending" },
        { $set: { paymentStatus: "failed" } },
      );
      return;
    }
  }
}

export async function POST(req: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error("STRIPE_WEBHOOK_SECRET is not configured");
    return NextResponse.json({ error: "Webhook not configured" }, { status: 500 });
  }
  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature" }, { status: 400 });
  }

  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, secret);
  } catch (err) {
    console.error("Webhook signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  try {
    await connectDB();
    try {
      await StripeEvent.create({ _id: event.id, type: event.type });
    } catch (err) {
      // Duplicate key: Stripe retried an event we already handled.
      if ((err as { code?: number }).code === 11000) {
        return NextResponse.json({ received: true, duplicate: true });
      }
      throw err;
    }
    try {
      await handle(event);
    } catch (err) {
      // Release the claim so Stripe's retry is processed.
      await StripeEvent.deleteOne({ _id: event.id });
      throw err;
    }
    return NextResponse.json({ received: true });
  } catch (err) {
    console.error("Stripe webhook failed:", event.id, err);
    return NextResponse.json({ error: "Webhook handler failed" }, { status: 500 });
  }
}
