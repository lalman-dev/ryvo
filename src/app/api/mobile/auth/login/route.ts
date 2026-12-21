import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { User } from "@/models/User";
import { issueMobileTokens } from "@/lib/mobile-auth";
import { MobileAuthAttempt } from "@/models/MobileAuthAttempt";
import { createHash } from "node:crypto";

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    const { email, password } = body as Record<string, unknown>;
    if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }
    await connectDB();
    const normalizedEmail = email.trim().toLowerCase();
    const clientIp = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const attemptKey = createHash("sha256").update(`${clientIp}:${normalizedEmail}`).digest("hex");
    const now = new Date();
    const cutoff = new Date(now.getTime() - 15 * 60 * 1000);
    const recentAttempts = await MobileAuthAttempt.findOne({ key: attemptKey, windowStartedAt: { $gt: cutoff } }).lean();
    if ((recentAttempts?.attempts ?? 0) >= 8) return NextResponse.json({ error: "Too many sign-in attempts. Please wait 15 minutes and try again." }, { status: 429 });
    const user = await User.findOne({ email: normalizedEmail });
    if (!user?.password || !(await bcrypt.compare(password, user.password))) {
      const attempt = await MobileAuthAttempt.findOneAndUpdate(
        { key: attemptKey },
        [{ $set: {
          attempts: { $cond: [{ $gt: ["$windowStartedAt", cutoff] }, { $add: [{ $ifNull: ["$attempts", 0] }, 1] }, 1] },
          windowStartedAt: { $cond: [{ $gt: ["$windowStartedAt", cutoff] }, "$windowStartedAt", now] },
          expiresAt: new Date(now.getTime() + 20 * 60 * 1000),
        } }],
        { upsert: true, new: true },
      );
      if ((attempt?.attempts ?? 0) > 8) return NextResponse.json({ error: "Too many sign-in attempts. Please wait 15 minutes and try again." }, { status: 429 });
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }
    await MobileAuthAttempt.deleteOne({ key: attemptKey });
    const tokens = await issueMobileTokens(user._id.toString());
    return NextResponse.json({ ...tokens, user: { id: user._id.toString(), name: user.name, email: user.email, image: user.image ?? null } });
  } catch (error) {
    console.error("MOBILE LOGIN ERROR", error);
    return NextResponse.json({ error: "Unable to sign in" }, { status: 500 });
  }
}
