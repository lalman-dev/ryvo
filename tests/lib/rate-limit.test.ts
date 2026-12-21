import { beforeEach, describe, expect, it, vi } from "vitest";

const { findOneAndUpdate } = vi.hoisted(() => ({ findOneAndUpdate: vi.fn() }));
vi.mock("@/lib/db", () => ({ connectDB: vi.fn() }));
vi.mock("@/models/RateLimit", () => ({ RateLimit: { findOneAndUpdate } }));

import { clientIp, rateLimit } from "@/lib/rate-limit";

const now = new Date("2026-01-01T00:00:00Z");
const windowEnd = new Date(now.getTime() + 60_000);

beforeEach(() => vi.resetAllMocks());

describe("rateLimit", () => {
  it("allows requests up to the limit and reports retryAfter", async () => {
    findOneAndUpdate.mockResolvedValue({ count: 3, expiresAt: windowEnd });
    expect(await rateLimit("k", 3, 60, now)).toEqual({ ok: true, retryAfter: 60 });
  });

  it("blocks once the limit is exceeded", async () => {
    findOneAndUpdate.mockResolvedValue({ count: 4, expiresAt: windowEnd });
    expect((await rateLimit("k", 3, 60, now)).ok).toBe(false);
  });

  it("starts a new window when none is active", async () => {
    findOneAndUpdate
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ count: 1, expiresAt: windowEnd });
    expect((await rateLimit("k", 3, 60, now)).ok).toBe(true);
    expect(findOneAndUpdate.mock.calls[1][1].$set).toMatchObject({ count: 1, expiresAt: windowEnd });
  });

  it("retries the increment when it loses the upsert race", async () => {
    findOneAndUpdate
      .mockResolvedValueOnce(null)
      .mockRejectedValueOnce({ code: 11000 })
      .mockResolvedValueOnce({ count: 2, expiresAt: windowEnd });
    expect((await rateLimit("k", 3, 60, now)).ok).toBe(true);
    expect(findOneAndUpdate).toHaveBeenCalledTimes(3);
  });

  it("fails open when the database is unavailable", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    findOneAndUpdate.mockRejectedValue(new Error("down"));
    expect(await rateLimit("k", 3, 60, now)).toEqual({ ok: true, retryAfter: 0 });
  });
});

describe("clientIp", () => {
  it("prefers platform headers over x-forwarded-for", () => {
    const h = new Headers({ "x-forwarded-for": "6.6.6.6", "x-real-ip": "2.2.2.2", "x-vercel-forwarded-for": "1.1.1.1" });
    expect(clientIp(h)).toBe("1.1.1.1");
    h.delete("x-vercel-forwarded-for");
    expect(clientIp(h)).toBe("2.2.2.2");
    h.delete("x-real-ip");
    expect(clientIp(h)).toBe("6.6.6.6");
    expect(clientIp(new Headers())).toBe("unknown");
  });
});
