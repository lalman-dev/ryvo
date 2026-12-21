import { Schema, model, models } from "mongoose";

/** Fixed-window counter. Documents delete themselves once the window ends. */
const RateLimitSchema = new Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, required: true, default: 0 },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

export const RateLimit = models.RateLimit || model("RateLimit", RateLimitSchema);
