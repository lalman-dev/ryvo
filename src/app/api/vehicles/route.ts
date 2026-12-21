import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Vehicle } from "@/models/Vehicle";
import { apiError } from "@/lib/http";
import { parsePrice } from "@/lib/validation";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type");
    const min = parsePrice(searchParams.get("minPrice"));
    const max = parsePrice(searchParams.get("maxPrice"));
    if (!min.ok || !max.ok) {
      return apiError(400, "Prices must be non-negative numbers", "INVALID_PRICE");
    }

    await connectDB();

    const query: Record<string, unknown> = { available: true };
    if (type && type !== "all") query.type = type;
    if (min.value !== undefined || max.value !== undefined) {
      query.pricePerDay = {
        ...(min.value !== undefined && { $gte: min.value }),
        ...(max.value !== undefined && { $lte: max.value }),
      };
    }

    const vehicles = await Vehicle.find(query).sort({ pricePerDay: 1 });

    return NextResponse.json({ vehicles });
  } catch (error) {
    console.error("VEHICLES ERROR:", error);
    return apiError(500, "Failed to load vehicles", "INTERNAL_ERROR");
  }
}
