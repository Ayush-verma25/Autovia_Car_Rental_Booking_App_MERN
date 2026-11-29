import { Router } from "express";
import {
  changeBookingStatus,
  checkAvailablityOfCar,
  createBooking,
  getOwnerBookings,
  getUserBookings,
} from "../controllers/bookingControllers.js";
import { protect } from "../middlewares/auth.js";

const bookingRoutes = Router();

bookingRoutes.post("/check-availability", checkAvailablityOfCar);
bookingRoutes.post("/create", protect, createBooking);
bookingRoutes.get("/user", protect, getUserBookings);
bookingRoutes.get("/owner", protect, getOwnerBookings);
bookingRoutes.post("/change-status", protect, changeBookingStatus);

export default bookingRoutes;