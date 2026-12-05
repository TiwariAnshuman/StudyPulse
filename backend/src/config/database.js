import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDatabase() {
  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });

    console.log("MongoDB connected successfully");
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    throw error;
  }
}

export async function supportsMongoTransactions() {
  const hello = await mongoose.connection.db.admin().command({
    hello: 1,
  });

  return Boolean(hello.setName || hello.msg === "isdbgrid");
}