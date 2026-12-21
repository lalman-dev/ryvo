import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { seedVehicles } from "@/lib/seed";

const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

// POST (not GET): this changes data, so links and crawlers must not trigger it.
export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === "production") {
    const secret = process.env.SEED_SECRET;
    const provided = req.headers.get("x-seed-secret") ?? "";
    if (
      process.env.ALLOW_SEED !== "true" ||
      !secret ||
      !safeEqual(provided, secret)
    ) {
      return NextResponse.json({ error: "Not allowed" }, { status: 403 });
    }
  }

  try {
    await seedVehicles();
    return NextResponse.json({ message: "Database seeded successfully" });
  } catch (error) {
    console.error("SEED ERROR:", error);
    return NextResponse.json({ error: "Seeding failed" }, { status: 500 });
  }
}
