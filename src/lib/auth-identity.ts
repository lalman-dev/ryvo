import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { Booking } from "@/models/Booking";

/**
 * Google profiles carry Google's own id, not our Mongo _id. Resolve the real
 * user id, and move any bookings recorded under the old Google id so every
 * sign-in method ends up with a single identity.
 */
export async function resolveGoogleUserId(
  googleId: string,
  email: string,
): Promise<string | null> {
  await connectDB();
  const user = await User.findOne({ email: email.toLowerCase() }).select("_id");
  if (!user) return null;
  const id = String(user._id);
  if (googleId !== id) {
    await Booking.updateMany({ userId: googleId }, { $set: { userId: id } });
  }
  return id;
}
