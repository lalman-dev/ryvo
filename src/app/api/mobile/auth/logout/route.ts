import { NextRequest, NextResponse } from "next/server";
import { revokeMobileRefreshToken } from "@/lib/mobile-auth";

export async function POST(request: NextRequest) {
  try {
    const { refreshToken } = await request.json();
    if (typeof refreshToken === "string" && refreshToken) await revokeMobileRefreshToken(refreshToken);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Unable to sign out" }, { status: 400 });
  }
}
