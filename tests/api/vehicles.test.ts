import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { find, sort } = vi.hoisted(() => ({ find: vi.fn(), sort: vi.fn() }));
vi.mock("@/lib/db", () => ({ connectDB: vi.fn() }));
vi.mock("@/models/Vehicle", () => ({ Vehicle: { find } }));

import { GET } from "@/app/api/vehicles/route";

const get = (qs = "") => GET(new NextRequest(`http://localhost/api/vehicles${qs}`));

beforeEach(() => {
  vi.resetAllMocks();
  find.mockReturnValue({ sort });
  sort.mockResolvedValue([]);
});

describe("GET /api/vehicles", () => {
  it("builds a price range query", async () => {
    expect((await get("?type=suv&minPrice=100&maxPrice=300")).status).toBe(200);
    expect(find).toHaveBeenCalledWith({ available: true, type: "suv", pricePerDay: { $gte: 100, $lte: 300 } });
  });

  it("rejects a non-numeric price instead of querying with NaN", async () => {
    const res = await get("?minPrice=abc");
    expect(res.status).toBe(400);
    expect(find).not.toHaveBeenCalled();
  });

  it("does not leak internal error text", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    sort.mockRejectedValue(new Error("mongo secret detail"));
    const res = await get();
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain("mongo secret detail");
  });
});
