import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { getRequestUserId } from "@/lib/mobile-auth";

export async function GET(request: NextRequest) {
  const userId = await getRequestUserId(request);
  if (!userId) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  await connectDB();
  const user = await User.findById(userId).select("name email image").lean();
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
  return NextResponse.json({ user: { id: user._id.toString(), name: user.name, email: user.email, image: user.image ?? null } });
}
