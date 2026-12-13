import mongoose from "mongoose";

declare global {
  var mongoose: { conn: typeof import("mongoose") | null; promise: Promise<typeof import("mongoose") | null> | null } | undefined;
}

const MONGODB_URI = process.env.MONGODB_URI;

mongoose.set("bufferCommands", false);

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

async function connectDB() {
  if (!MONGODB_URI) {
    return null;
  }

  if (cached!.conn) {
    return cached!.conn;
  }

  if (!cached!.promise) {
    cached!.promise = mongoose
      .connect(MONGODB_URI, { bufferCommands: false, serverSelectionTimeoutMS: 2000 })
      .then((m) => m)
      .catch((err) => {
        console.warn("MongoDB not connected — some features may not work:", err?.message || err);
        cached!.promise = null;
        return null;
      });
  }

  cached!.conn = await cached!.promise;
  return cached!.conn;
}

export { connectDB };
