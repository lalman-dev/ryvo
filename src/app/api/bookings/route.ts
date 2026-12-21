import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Booking } from "@/models/Booking";
import { Vehicle } from "@/models/Vehicle";
import { getRequestUserId } from "@/lib/mobile-auth";
import { apiError, OBJECT_ID_PATTERN } from "@/lib/http";
import {
  computeTotalPrice,
  hasBlockingBooking,
  holdExpiry,
  validateBookingDates,
} from "@/lib/booking";

const MAX_LOCATION_LENGTH = 200;

export async function POST(req: NextRequest) {
  try {
    const userId = await getRequestUserId(req);
    if (!userId) {
      return apiError(401, "You must be signed in to book a vehicle", "UNAUTHORISED");
    }

    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return apiError(400, "Request body must be valid JSON", "INVALID_JSON");
    }
    if (typeof body !== "object" || body === null) {
      return apiError(400, "Request body must be a JSON object", "INVALID_BODY");
    }

    // totalDays / totalPrice sent by clients are intentionally ignored:
    // duration and price are always derived on the server.
    const { vehicleId, startDate, endDate, pickupLocation } = body as Record<
      string,
      unknown
    >;

    if (typeof vehicleId !== "string" || !OBJECT_ID_PATTERN.test(vehicleId)) {
      return apiError(400, "A valid vehicleId is required", "INVALID_VEHICLE_ID");
    }
    const location =
      typeof pickupLocation === "string" ? pickupLocation.trim() : "";
    if (!location || location.length > MAX_LOCATION_LENGTH) {
      return apiError(
        400,
        `Pickup location is required (max ${MAX_LOCATION_LENGTH} characters)`,
        "INVALID_PICKUP_LOCATION",
      );
    }

    const now = new Date();
    const dates = validateBookingDates(startDate, endDate, now);
    if (!dates.ok) return apiError(400, dates.error, dates.code);
    const { startDate: start, endDate: end, totalDays } = dates.value;

    await connectDB();

    const vehicle = await Vehicle.findById(vehicleId).lean();
    if (!vehicle) {
      return apiError(404, "Vehicle not found", "VEHICLE_NOT_FOUND");
    }
    const totalPrice = computeTotalPrice(totalDays, vehicle.pricePerDay);
    if (!vehicle.available || totalPrice === null) {
      return apiError(
        409,
        "This vehicle is not available for booking",
        "VEHICLE_UNAVAILABLE",
      );
    }

    if (await hasBlockingBooking(vehicleId, start, end, now)) {
      return apiError(
        409,
        "This vehicle is already booked for the selected dates",
        "DATES_UNAVAILABLE",
      );
    }

    const booking = await Booking.create({
      userId,
      vehicleId,
      startDate: start,
      endDate: end,
      totalDays,
      totalPrice,
      pickupLocation: location,
      status: "pending",
      paymentStatus: "pending",
      expiresAt: holdExpiry(now),
    });

    // Two requests can both pass the check above. Whichever booking has the
    // lower _id keeps the dates; the other cancels itself.
    if (
      await hasBlockingBooking(vehicleId, start, end, now, {
        beforeId: booking._id,
      })
    ) {
      await Booking.updateOne({ _id: booking._id }, { status: "cancelled" });
      return apiError(
        409,
        "This vehicle is already booked for the selected dates",
        "DATES_UNAVAILABLE",
      );
    }

    return NextResponse.json({ booking }, { status: 201 });
  } catch (error) {
    console.error("BOOKING CREATE ERROR:", error);
    return apiError(500, "Failed to create booking", "INTERNAL_ERROR");
  }
}

export async function GET(req: NextRequest) {
  try {
    const userId = await getRequestUserId(req);

    if (!userId) {
      return apiError(401, "Unauthorised", "UNAUTHORISED");
    }

    await connectDB();

    const bookings = await Booking.find({ userId })
      .populate("vehicleId")
      .sort({ createdAt: -1 });

    return NextResponse.json({ bookings });
  } catch (error) {
    console.error("BOOKING LIST ERROR:", error);
    return apiError(500, "Failed to fetch bookings", "INTERNAL_ERROR");
  }
}
