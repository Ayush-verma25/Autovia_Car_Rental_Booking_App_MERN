import express from "express";
import "dotenv/config";
import cors from "cors";
import connectDB from "./config/db.js";
import userRouter from "./routes/userRoutes.js";
import ownerRouter from "./routes/ownerRoutes.js";
import bookingRoutes from "./routes/bookingRoutes.js";

// Initialize Express App
const app = express();

if (
  typeof process.env.JWT_SECRET !== "string" ||
  process.env.JWT_SECRET.trim().length < 32
) {
  throw new Error("JWT_SECRET must contain at least 32 characters.");
}

const configuredOrigins = (process.env.CLIENT_URLS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedOrigins =
  configuredOrigins.length > 0
    ? configuredOrigins
    : process.env.NODE_ENV === "production"
      ? []
      : [
          "http://localhost:5173",
          "http://127.0.0.1:5173",
          "http://localhost:4173",
          "http://127.0.0.1:4173",
        ];

if (process.env.NODE_ENV === "production" && allowedOrigins.length === 0) {
  throw new Error("CLIENT_URLS must contain the deployed frontend origin.");
}

// Connect Database
await connectDB();

// Middleware
app.use(
  cors({
    origin(origin, callback) {
      callback(null, !origin || allowedOrigins.includes(origin));
    },
  }),
);
app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => res.send("Server is Up and Running!"));

// App API Routes
app.use("/api/user", userRouter);
app.use("/api/owner", ownerRouter);
app.use("/api/bookings", bookingRoutes);

app.use((error, req, res, next) => {
  if (error?.name === "MulterError") {
    const isFileTooLarge = error.code === "LIMIT_FILE_SIZE";
    return res.status(isFileTooLarge ? 413 : 400).json({
      success: false,
      message: isFileTooLarge
        ? "Images must be 4 MB or smaller."
        : "Invalid image upload.",
    });
  }

  return next(error);
});

const PORT = process.env.PORT || 7000;
if (process.env.VERCEL !== "1") {
  app.listen(PORT, () => console.log(`Server is Running on port ${PORT}`));
}

export default app;
