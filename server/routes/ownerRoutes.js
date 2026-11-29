import { Router } from "express";
import { protect } from "../middlewares/auth.js";
import {
  addCar,
  changeRoleToOwner,
  deleteCar,
  getDashboardData,
  getOwnerCars,
  toggleCarAvailablity,
  updateUserImage,
} from "../controllers/ownerControllers.js";
import upload from "../middlewares/multer.js";

const ownerRouter = Router();

ownerRouter.post("/change-role", protect, changeRoleToOwner);
ownerRouter.post("/add-car", protect, upload.single("image"), addCar);
ownerRouter.get("/cars", protect, getOwnerCars);
ownerRouter.post("/toggle-car", protect, toggleCarAvailablity);
ownerRouter.delete("/delete-car", protect, deleteCar);

ownerRouter.get("/dashboard", protect, getDashboardData);
ownerRouter.post(
  "/update-image",
  protect,
  upload.single("image"),
  updateUserImage,
);

export default ownerRouter;
