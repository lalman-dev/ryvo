export interface Vehicle {
  _id: string;
  name: string;
  type: "sedan" | "suv" | "hatchback" | "luxury" | "van" | "truck" | "bike";
  description: string;
  pricePerDay: number;
  seats: number;
  transmission: "manual" | "automatic";
  fuel: "petrol" | "diesel" | "electric" | "hybrid";
  image: string;
  images?: string[];
  available: boolean;
  features: string[];
}

export interface Booking {
  _id: string;
  userId: string;
  vehicleId: Vehicle;
  startDate: string;
  endDate: string;
  totalDays: number;
  totalPrice: number;
  status: "pending" | "confirmed" | "cancelled";
  paymentStatus?: "pending" | "paid" | "failed" | "refunded";
  pickupLocation: string;
  createdAt: string;
}
