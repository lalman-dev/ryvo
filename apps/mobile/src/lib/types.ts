export type VehicleType = "sedan" | "suv" | "hatchback" | "luxury" | "van" | "truck" | "bike";
export type Vehicle = {
  _id: string; name: string; type: VehicleType; description: string; pricePerDay: number;
  seats: number; transmission: "manual" | "automatic"; fuel: "petrol" | "diesel" | "electric" | "hybrid";
  image: string; images?: string[]; available: boolean; features: string[];
};
export type Booking = {
  _id: string; userId: string; vehicleId: Vehicle | string; startDate: string; endDate: string;
  totalDays: number; totalPrice: number; status: "pending" | "confirmed" | "cancelled";
  paymentStatus?: "pending" | "paid" | "failed"; pickupLocation: string; createdAt: string;
};
export type User = { id: string; name: string; email: string; image?: string | null };
