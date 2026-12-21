import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { Vehicle } from "@/models/Vehicle";
import { getRequestUserId } from "@/lib/mobile-auth";
import { apiError, OBJECT_ID_PATTERN } from "@/lib/http";

// Sessions issued before the Google identity fix carry a non-ObjectId id;
// asking those users to sign in again gives them a valid one.
async function currentUserId(request: NextRequest) {
  const id = await getRequestUserId(request);
  return id && OBJECT_ID_PATTERN.test(id) ? id : null;
}

export async function GET(request: NextRequest) {
  try {
    const userId = await currentUserId(request);
    if (!userId) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
    await connectDB();
    const user = await User.findById(userId).populate("favorites").select("favorites").lean();
    return NextResponse.json({ vehicles: user?.favorites ?? [] });
  } catch (error) {
    console.error("FAVORITES GET ERROR:", error);
    return apiError(500, "Failed to load favorites", "INTERNAL_ERROR");
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = await currentUserId(request);
    if (!userId) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
    const body = await request.json().catch(() => null) as { vehicleId?: unknown; action?: unknown } | null;
    if (!body || typeof body.vehicleId !== "string" || !OBJECT_ID_PATTERN.test(body.vehicleId) || !["add", "remove"].includes(String(body.action))) {
      return NextResponse.json({ error: "A valid vehicleId and add/remove action are required" }, { status: 400 });
    }
    await connectDB();
    if (body.action === "add") {
      const vehicleExists = await Vehicle.exists({ _id: body.vehicleId, available: true });
      if (!vehicleExists) return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
      await User.updateOne({ _id: userId }, { $addToSet: { favorites: body.vehicleId } });
    } else {
      await User.updateOne({ _id: userId }, { $pull: { favorites: body.vehicleId } });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("FAVORITES POST ERROR:", error);
    return apiError(500, "Failed to update favorites", "INTERNAL_ERROR");
  }
}
