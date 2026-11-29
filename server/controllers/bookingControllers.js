import mongoose from "mongoose";
import Booking from "../models/booking.js";
import Car from "../models/Car.js";

const getDateRange = (pickupDate, returnDate) => {
  const pickup = new Date(pickupDate);
  const returned = new Date(returnDate);

  if (
    !pickupDate ||
    !returnDate ||
    !Number.isFinite(pickup.getTime()) ||
    !Number.isFinite(returned.getTime()) ||
    returned <= pickup
  ) {
    return null;
  }

  return { pickup, returned };
};

const createRequestError = (status, message) =>
  Object.assign(new Error(message), { status });

// Function to Check Availablity of Car for a given Date
export const checkAvailablity = async (
  car,
  pickupDate,
  returnDate,
  session,
) => {
  const query = Booking.find({
    car,
    pickupDate: { $lt: returnDate },
    returnDate: { $gt: pickupDate },
    status: { $in: ["pending", "confirmed"] },
  });

  if (session) {
    query.session(session);
  }

  const bookings = await query;
  return bookings.length === 0;
};

// API to check Availablity of Cars, for the given Date and Location
export const checkAvailablityOfCar = async (req, res) => {
  try {
    const { location, pickupDate, returnDate } = req.body;
    const dateRange = getDateRange(pickupDate, returnDate);
    if (!dateRange) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid booking date range." });
    }

    const cars = await Car.find({ location, isAvailable: true });

    const availableCarsPromises = cars.map(async (car) => {
      const isAvailable = await checkAvailablity(
        car._id,
        dateRange.pickup,
        dateRange.returned,
      );
      return { ...car._doc, isAvailable };
    });

    let availableCars = await Promise.all(availableCarsPromises);
    availableCars = availableCars.filter((car) => car.isAvailable);

    return res.json({ success: true, availableCars });
  } catch (error) {
    console.error("Failed to check car availability:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to check car availability." });
  }
};

// API to Create Booking
export const createBooking = async (req, res) => {
  const { _id } = req.user;
  const { car, pickupDate, returnDate } = req.body;
  const dateRange = getDateRange(pickupDate, returnDate);

  if (!dateRange) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid booking date range." });
  }

  if (!mongoose.isValidObjectId(car)) {
    return res.status(400).json({ success: false, message: "Invalid car ID." });
  }

  let session;
  try {
    session = await Booking.startSession();
    await session.withTransaction(async () => {
      const carData = await Car.findOneAndUpdate(
        { _id: car, isAvailable: true },
        { $inc: { reservationVersion: 1 } },
        { new: true, session, timestamps: false },
      );

      if (!carData) {
        const carExists = await Car.exists({ _id: car }).session(session);
        throw createRequestError(
          carExists ? 409 : 404,
          carExists ? "Car is not available." : "Car not found.",
        );
      }

      if (!Number.isFinite(carData.pricePerDay) || carData.pricePerDay < 0) {
        throw createRequestError(409, "Car has an invalid daily price.");
      }

      const isAvailable = await checkAvailablity(
        car,
        dateRange.pickup,
        dateRange.returned,
        session,
      );
      if (!isAvailable) {
        throw createRequestError(409, "Car is not available for these dates.");
      }

      const noOfDays = Math.ceil(
        (dateRange.returned - dateRange.pickup) / (1000 * 60 * 60 * 24),
      );
      const booking = new Booking({
        car,
        owner: carData.owner,
        user: _id,
        pickupDate: dateRange.pickup,
        returnDate: dateRange.returned,
        price: carData.pricePerDay * noOfDays,
      });

      await booking.save({ session });
    });

    return res
      .status(201)
      .json({ success: true, message: "Booking created successfully." });
  } catch (error) {
    if (error.status) {
      return res
        .status(error.status)
        .json({ success: false, message: error.message });
    }

    console.error("Failed to create booking:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to create booking." });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

// API to list User Bookings
export const getUserBookings = async (req, res) => {
  try {
    const { _id } = req.user;
    const bookings = await Booking.find({ user: _id })
      .populate("car")
      .sort({ createdAt: -1 });
    return res.json({ success: true, bookings });
  } catch (error) {
    console.error("Failed to get user bookings:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to get bookings." });
  }
};

// API to get Owner Bookings
export const getOwnerBookings = async (req, res) => {
  try {
    if (req.user.role !== "owner") {
      return res
        .status(403)
        .json({ success: false, message: "Unauthorized!" });
    }

    const bookings = await Booking.find({ owner: req.user._id })
      .populate("car")
      .populate("user", "name email image")
      .sort({ createdAt: -1 });

    return res.json({ success: true, bookings });
  } catch (error) {
    console.error("Failed to get owner bookings:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to get bookings." });
  }
};

// API to change booking status
export const changeBookingStatus = async (req, res) => {
  try {
    const { _id } = req.user;
    const { bookingId, status } = req.body;

    if (!["pending", "confirmed", "cancelled"].includes(status)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid booking status." });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found." });
    }

    if (booking.owner.toString() !== _id.toString()) {
      return res
        .status(403)
        .json({ success: false, message: "Unauthorized!" });
    }

    const filter = { _id: bookingId, owner: _id };
    if (status !== "cancelled") filter.status = { $ne: "cancelled" };
    const result = await Booking.updateOne(filter, { $set: { status } });
    if (!result.matchedCount) {
      return res.status(409).json({
        success: false,
        message: "Cancelled bookings cannot be reactivated.",
      });
    }

    return res.json({ success: true, message: "Status updated!" });
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ success: false, message: error.message });
    }

    console.error("Failed to update booking status:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to update booking status." });
  }
};
