import { beforeEach, describe, expect, it, vi } from "vitest";

const { findOne, select, updateMany } = vi.hoisted(() => ({
  findOne: vi.fn(), select: vi.fn(), updateMany: vi.fn(),
}));
vi.mock("@/lib/db", () => ({ connectDB: vi.fn() }));
vi.mock("@/models/User", () => ({ User: { findOne } }));
vi.mock("@/models/Booking", () => ({ Booking: { updateMany } }));

import { resolveGoogleUserId } from "@/lib/auth-identity";

beforeEach(() => {
  vi.resetAllMocks();
  findOne.mockReturnValue({ select });
});

describe("resolveGoogleUserId", () => {
  it("returns the Mongo id and moves bookings recorded under the Google id", async () => {
    select.mockResolvedValue({ _id: "64b0000000000000000000a1" });
    expect(await resolveGoogleUserId("1234567890", "Ann@Example.com")).toBe("64b0000000000000000000a1");
    expect(findOne).toHaveBeenCalledWith({ email: "ann@example.com" });
    expect(updateMany).toHaveBeenCalledWith({ userId: "1234567890" }, { $set: { userId: "64b0000000000000000000a1" } });
  });

  it("does nothing to bookings when the ids already match", async () => {
    select.mockResolvedValue({ _id: "64b0000000000000000000a1" });
    await resolveGoogleUserId("64b0000000000000000000a1", "a@b.com");
    expect(updateMany).not.toHaveBeenCalled();
  });

  it("returns null for an unknown user", async () => {
    select.mockResolvedValue(null);
    expect(await resolveGoogleUserId("1", "a@b.com")).toBeNull();
    expect(updateMany).not.toHaveBeenCalled();
  });
});
