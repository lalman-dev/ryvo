import { Schema, model, models } from "mongoose";

const MobileRefreshTokenSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
    revokedAt: { type: Date },
  },
  { timestamps: true },
);

export const MobileRefreshToken =
  models.MobileRefreshToken || model("MobileRefreshToken", MobileRefreshTokenSchema);
