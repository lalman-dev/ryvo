import { createHmac, randomBytes, createHash, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { MobileRefreshToken } from "@/models/MobileRefreshToken";

const ACCESS_SECONDS = 15 * 60;
const REFRESH_DAYS = 30;

type AccessPayload = { sub: string; exp: number; typ: "access" };
const secret = () => {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) throw new Error("AUTH_SECRET must be configured with at least 32 characters");
  return value;
};
const b64 = (value: string | Buffer) => Buffer.from(value).toString("base64url");
const sign = (value: string) => createHmac("sha256", secret()).update(value).digest("base64url");
const hashRefresh = (token: string) => createHash("sha256").update(token).digest("hex");

export function createAccessToken(userId: string): string {
  const header = b64(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload: AccessPayload = { sub: userId, exp: Math.floor(Date.now() / 1000) + ACCESS_SECONDS, typ: "access" };
  const body = b64(JSON.stringify(payload));
  const unsigned = `${header}.${body}`;
  return `${unsigned}.${sign(unsigned)}`;
}

export function verifyAccessToken(token: string): string | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const unsigned = `${parts[0]}.${parts[1]}`;
    const expected = Buffer.from(sign(unsigned));
    const received = Buffer.from(parts[2]);
    if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString()) as AccessPayload;
    if (payload.typ !== "access" || !payload.sub || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return payload.sub;
  } catch {
    return null;
  }
}

export async function issueMobileTokens(userId: string) {
  await connectDB();
  const refreshToken = randomBytes(48).toString("base64url");
  await MobileRefreshToken.create({
    userId,
    tokenHash: hashRefresh(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_DAYS * 24 * 60 * 60 * 1000),
  });
  return { accessToken: createAccessToken(userId), refreshToken, tokenType: "Bearer", expiresIn: ACCESS_SECONDS };
}

export async function rotateMobileRefreshToken(token: string) {
  await connectDB();
  const tokenHash = hashRefresh(token);
  const current = await MobileRefreshToken.findOneAndUpdate(
    { tokenHash, revokedAt: { $exists: false }, expiresAt: { $gt: new Date() } },
    { $set: { revokedAt: new Date() } },
    { new: true },
  );
  if (!current) return null;
  return issueMobileTokens(current.userId);
}

export async function revokeMobileRefreshToken(token: string) {
  await connectDB();
  await MobileRefreshToken.updateOne({ tokenHash: hashRefresh(token), revokedAt: { $exists: false } }, { $set: { revokedAt: new Date() } });
}

export async function getRequestUserId(request?: NextRequest): Promise<string | null> {
  const authorization = request?.headers.get("authorization");
  if (authorization?.startsWith("Bearer ")) return verifyAccessToken(authorization.slice(7));
  const session = await auth();
  return session?.user?.id ?? null;
}
