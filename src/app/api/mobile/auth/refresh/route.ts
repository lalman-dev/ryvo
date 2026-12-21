import { NextRequest, NextResponse } from "next/server";
import { rotateMobileRefreshToken } from "@/lib/mobile-auth";

export async function POST(request: NextRequest) {
  try {
    const { refreshToken } = await request.json();
    if (typeof refreshToken !== "string" || !refreshToken) return NextResponse.json({ error: "Refresh token is required" }, { status: 400 });
    const tokens = await rotateMobileRefreshToken(refreshToken);
    if (!tokens) return NextResponse.json({ error: "Session expired. Please sign in again." }, { status: 401 });
    return NextResponse.json(tokens);
  } catch {
    return NextResponse.json({ error: "Unable to refresh session" }, { status: 400 });
  }
}
