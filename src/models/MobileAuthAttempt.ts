import { Schema, model, models } from "mongoose";

const MobileAuthAttemptSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    attempts: { type: Number, required: true, default: 0 },
    windowStartedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  { timestamps: true },
);

export const MobileAuthAttempt =
  models.MobileAuthAttempt || model("MobileAuthAttempt", MobileAuthAttemptSchema);
