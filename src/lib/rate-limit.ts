import { connectDB } from "@/lib/db";
import { RateLimit } from "@/models/RateLimit";

/** Client IP from platform headers first; x-forwarded-for is a last resort. */
export function clientIp(headers: Headers): string {
  return (
    headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() ||
    headers.get("x-real-ip")?.trim() ||
    headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "unknown"
  );
}

const incrementActive = (key: string, now: Date) =>
  RateLimit.findOneAndUpdate(
    { key, expiresAt: { $gt: now } },
    { $inc: { count: 1 } },
    { new: true },
  );

/**
 * Fixed-window limiter backed by MongoDB. Fails open: if the limiter itself
 * is down, logins and sign-ups keep working rather than locking everyone out.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
  now: Date = new Date(),
): Promise<{ ok: boolean; retryAfter: number }> {
  try {
    await connectDB();
    let doc = await incrementActive(key, now);
    if (!doc) {
      try {
        doc = await RateLimit.findOneAndUpdate(
          { key },
          { $set: { count: 1, expiresAt: new Date(now.getTime() + windowSeconds * 1000) } },
          { upsert: true, new: true },
        );
      } catch (err) {
        if ((err as { code?: number }).code !== 11000) throw err;
        doc = await incrementActive(key, now); // lost the upsert race
      }
    }
    if (!doc) return { ok: true, retryAfter: 0 };
    return {
      ok: doc.count <= limit,
      retryAfter: Math.max(1, Math.ceil((doc.expiresAt.getTime() - now.getTime()) / 1000)),
    };
  } catch (error) {
    console.error("Rate limiter unavailable, allowing request:", error);
    return { ok: true, retryAfter: 0 };
  }
}
