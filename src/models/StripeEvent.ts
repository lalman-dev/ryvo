import { Schema, model, models } from "mongoose";

/** One row per processed Stripe event id. The unique _id makes webhooks idempotent. */
const StripeEventSchema = new Schema({
  _id: { type: String, required: true },
  type: { type: String, required: true },
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 30 },
});

export const StripeEvent =
  models.StripeEvent || model("StripeEvent", StripeEventSchema);
