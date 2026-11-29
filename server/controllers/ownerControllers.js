import { toFile } from "@imagekit/nodejs";
import { fileTypeFromBuffer } from "file-type";
import imageKit, { getImageKitUrl } from "../config/ImageKit.js";
import Car from "../models/Car.js";
import User from "../models/User.js";
import Booking from "../models/booking.js";

export const changeRoleToOwner = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { role: "owner" },
      { new: true },
    );

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found." });
    }

    return res
      .status(200)
      .json({ success: true, message: "Now you can list your cars!" });
  } catch (error) {
    console.error("Failed to change user role:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to update user role." });
  }
};

// API to AddCar
export const addCar = async (req, res) => {
  if (req.user.role !== "owner") {
    return res
      .status(403)
      .json({ success: false, message: "Only owners can list cars." });
  }

  if (!req.file) {
    return res
      .status(400)
      .json({ success: false, message: "A car image is required." });
  }

  const imageType = await fileTypeFromBuffer(req.file.buffer);
  if (!imageType?.mime.startsWith("image/")) {
    return res
      .status(400)
      .json({ success: false, message: "The uploaded file is not a supported image." });
  }

  let car;
  try {
    car = JSON.parse(req.body.carData);
  } catch {
    return res
      .status(400)
      .json({ success: false, message: "Car details must be valid JSON." });
  }

  if (!car || typeof car !== "object" || Array.isArray(car)) {
    return res
      .status(400)
      .json({ success: false, message: "Car details must be a JSON object." });
  }

  const carDocument = new Car({
    ...car,
    owner: req.user._id,
    image: "pending",
  });

  try {
    await carDocument.validate();
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }

  let uploadedImage;
  try {
    uploadedImage = await imageKit.files.upload({
      file: await toFile(req.file.buffer, req.file.originalname, {
        type: imageType.mime,
      }),
      fileName: req.file.originalname,
      folder: "/cars",
      useUniqueFileName: true,
    });

    if (!uploadedImage.fileId || !uploadedImage.filePath) {
      throw new Error("ImageKit did not return the uploaded file details.");
    }

    carDocument.image = getImageKitUrl(uploadedImage.filePath);
    try {
      await carDocument.save();
    } catch (error) {
      try {
        const insertedCar = await Car.exists({ _id: carDocument._id });
        if (!insertedCar) {
          await imageKit.files.delete(uploadedImage.fileId);
        }
      } catch (reconciliationError) {
        console.error(
          "Could not reconcile failed car insertion or remove its image:",
          reconciliationError,
        );
      }

      throw error;
    }

    return res
      .status(201)
      .json({ success: true, message: "Car added successfully." });
  } catch (error) {
    console.error("Failed to add car:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to add car." });
  }
};

// APi to List Owner Cars
export const getOwnerCars = async (req, res) => {
  try {
    const { _id } = req.user;
    const cars = await Car.find({ owner: _id });
    res.status(200).json({ success: true, cars });
  } catch (error) {
    console.error(error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// API to Toggle Car Availability
export const toggleCarAvailablity = async (req, res) => {
  try {
    const { _id } = req.user;
    const { carId, isAvailable } = req.body;
    if (typeof isAvailable !== "boolean") {
      return res.status(400).json({ success: false, message: "isAvailable must be a boolean." });
    }
    const car = await Car.findOneAndUpdate(
      { _id: carId, owner: _id },
      { $set: { isAvailable } },
      { new: true },
    );
    if (!car) {
      if (!await Car.exists({ _id: carId })) {
        return res.status(404).json({ success: false, message: "Car not found." });
      }
      return res.status(403).json({ success: false, message: "Unauthorized!" });
    }
    return res.json({ success: true, message: "Availability updated!", isAvailable: car.isAvailable });
  } catch (error) {
    console.error(error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// APi to delete a Car
export const deleteCar = async (req, res) => {
  try {
    const { _id } = req.user;
    const { carId } = req.body;
    const car = await Car.findById(carId);

    if (!car) {
      return res.status(404).json({ success: false, message: "Car not found." });
    }

    //Checking is car belong to the user
    if (!car.owner || car.owner.toString() !== _id.toString()) {
      return res
        .status(403)
        .json({ success: false, message: "Unauthorized!" });
    }

    car.owner = null;
    car.isAvailable = false;

    await car.save();

    res.status(200).json({ success: true, message: "Car Removed!" });
  } catch (error) {
    console.error(error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// APi to get Dashboard data
export const getDashboardData = async (req, res) => {
  try {
    const { _id, role } = req.user;

    if (role !== "owner") {
      return res.json({ success: false, message: "Unauthorized!" });
    }

    const cars = await Car.find({ owner: _id });

    const bookings = await Booking.find({ owner: _id })
      .populate("car")
      .sort({ createdAt: -1 });

    const pendingBookings = await Booking.find({
      owner: _id,
      status: "pending",
    });

    const completedBookings = await Booking.find({
      owner: _id,
      status: "confirmed",
    });

    // Calculate monthlyRevenue from bookings where status is confirmed

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    const monthlyRevenue = bookings
      .filter(
        (booking) =>
          booking.status === "confirmed" &&
          booking.createdAt >= monthStart &&
          booking.createdAt < nextMonthStart,
      )
      .reduce((acc, booking) => acc + booking.price, 0);

    const getDashboardData = {
      totalCars: cars.length,
      totalBookings: bookings.length,
      pendingBookings: pendingBookings.length,
      completedBookings: completedBookings.length,
      recentBookings: bookings.slice(0, 3),
      monthlyRevenue,
    };

    res.json({ success: true, getDashboardData });
  } catch (error) {
    console.error(error.message);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// API to update user image

export const updateUserImage = async (req, res) => {
  try {
    const { _id } = req.user;
    const imageFile = req.file;
    if (!imageFile) {
      return res
        .status(400)
        .json({ success: false, message: "A profile image is required." });
    }

    const imageType = await fileTypeFromBuffer(imageFile.buffer);
    if (!imageType?.mime.startsWith("image/")) {
      return res.status(400).json({
        success: false,
        message: "The uploaded file is not a supported image.",
      });
    }

    const uploadedImage = await imageKit.files.upload({
      file: await toFile(imageFile.buffer, imageFile.originalname, {
        type: imageType.mime,
      }),
      fileName: imageFile.originalname,
      folder: "/users",
      useUniqueFileName: true,
    });

    if (!uploadedImage.filePath) {
      throw new Error("ImageKit did not return the uploaded file path.");
    }

    const image = getImageKitUrl(
      uploadedImage.filePath,
      "w-400,q-auto,f-webp",
    );
    let user;
    try {
      user = await User.findByIdAndUpdate(_id, { image }, { new: true });
    } finally {
      if (!user && uploadedImage.fileId) {
        try {
          if (!await User.exists({ image })) {
            await imageKit.files.delete(uploadedImage.fileId);
          }
        } catch (error) {
          console.error("Could not reconcile profile image:", error);
        }
      }
    }
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    return res.json({ success: true, message: "Image updated!", image });
  } catch (error) {
    console.error("Failed to update profile image:", error);
    return res
      .status(500)
      .json({ success: false, message: "Failed to update profile image." });
  }
};
