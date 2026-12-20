import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Vehicle } from "@/models/Vehicle";
import { OBJECT_ID_PATTERN } from "@/lib/http";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!OBJECT_ID_PATTERN.test(id)) return NextResponse.json({ error: "Invalid vehicle id" }, { status: 400 });
  try {
    await connectDB();
    const vehicle = await Vehicle.findOne({ _id: id, available: true }).lean();
    if (!vehicle) return NextResponse.json({ error: "Vehicle not found" }, { status: 404 });
    return NextResponse.json({ vehicle });
  } catch {
    return NextResponse.json({ error: "Unable to fetch vehicle" }, { status: 500 });
  }
}
