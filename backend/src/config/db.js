import mongoose from "mongoose";
import { User, Lease } from "../models.js";

export async function connectDB() {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET ||
      process.env.JWT_SECRET.length < 32 ||
      process.env.JWT_SECRET.startsWith("replace-with")) {
    throw Error("Set MONGO_URI and a new JWT_SECRET (32+ characters) in backend/.env.");
  }
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User.init(), Lease.init()]);
}
