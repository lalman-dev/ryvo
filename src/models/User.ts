import mongoose, { Schema, model, models } from "mongoose";

export interface IUser {
  _id: string;
  name: string;
  email: string;
  password?: string;
  image?: string;
  provider: "google" | "credentials";
  favorites?: mongoose.Types.ObjectId[];
  createdAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String },
    image: { type: String },
    favorites: [{ type: Schema.Types.ObjectId, ref: "Vehicle" }],
    provider: {
      type: String,
      enum: ["google", "credentials"],
      default: "credentials",
    },
  },
  { timestamps: true },
);

export const User = models.User || model("User", UserSchema);
