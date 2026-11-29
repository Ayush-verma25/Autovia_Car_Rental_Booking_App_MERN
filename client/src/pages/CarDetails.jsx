import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { assets } from "../assets/assets";
import Loader from "../components/Loader";
import { useAppContext } from "../context/AppContext";
import toast from "react-hot-toast";
import { motion } from "motion/react";

const formatDateInput = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getNextDate = (date) => {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + 1))
    .toISOString()
    .slice(0, 10);
};

const today = formatDateInput(new Date());

const CarDetails = () => {
  const { id } = useParams();
  const {
    cars,
    axios,
    currency,
    pickupDate,
    setPickupDate,
    returnDate,
    setReturnDate,
    token,
    setShowLogin,
  } = useAppContext();
  const navigate = useNavigate();
  const [fallbackResult, setFallbackResult] = useState(null);
  const [isBooking, setIsBooking] = useState(false);

  const carFromContext = cars.find((item) => item._id === id);
  const fallbackCar = fallbackResult?.id === id ? fallbackResult.car : null;
  const car = carFromContext || fallbackCar;
  const isLoadingCar = !car && fallbackResult?.id !== id;
  const minimumReturnDate = pickupDate ? getNextDate(pickupDate) : today;

  useEffect(() => {
    if (cars.some((item) => item._id === id)) return undefined;

    const controller = new AbortController();
    const fetchCar = async () => {
      try {
        const { data } = await axios.get("/api/user/cars", {
          signal: controller.signal,
        });
        if (!data.success) {
          throw new Error(data.message || "Unable to load this car.");
        }

        setFallbackResult({
          id,
          car: data.cars.find((item) => item._id === id) || null,
        });
      } catch (error) {
        if (controller.signal.aborted) return;

        toast.error(error.response?.data?.message || error.message);
        setFallbackResult({ id, car: null });
      }
    };

    fetchCar();
    return () => controller.abort();
  }, [axios, cars, id]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isBooking) return;

    if (!token) {
      setShowLogin(true);
      toast.error("Please log in to book this car.");
      return;
    }

    if (!pickupDate || !returnDate || returnDate <= pickupDate) {
      toast.error("Choose a valid pickup and return date.");
      return;
    }
    if (pickupDate < today) {
      toast.error("Pickup date cannot be in the past.");
      return;
    }

    setIsBooking(true);
    try {
      const { data } = await axios.post("/api/bookings/create", {
        car: id,
        pickupDate,
        returnDate,
      });

      if (data.success) {
        toast.success(data.message);
        navigate("/my-bookings");
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setIsBooking(false);
    }
  };

  return isLoadingCar ? (
    <Loader />
  ) : car ? (
    <div className="px-6 md:px-16 lg:px-24 xl:px-32 mt-16">
      <button
        onClick={() => navigate("/cars")}
        className="flex items-center gap-2 mb-6 text-gray-500 cursor-pointer"
      >
        <img src={assets.arrow_icon} alt="" className="rotate-180 opacity-65" />
        Back to all Cars
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
        {/* Left: Car Image & details */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="lg:col-span-2"
        >
          <motion.img
            initial={{ scale: 0.98, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5 }}
            src={car.image}
            alt={`${car.brand} ${car.model}`}
            className="w-full h-auto md:max-h-100 object-cover rounded-xl mb-6 shadow-md"
          />
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="space-y-6"
          >
            <div>
              <h1 className="text-3xl font-bold">
                {car.brand} {car.model}
              </h1>
              <p className="text-gray-500 text-lg">
                {car.category} ● {car.year}
              </p>
            </div>
            <hr className="border-borderColor my-6" />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                {
                  icon: assets.users_icon,
                  text: `${car.seating_capacity} Seats`,
                },
                { icon: assets.fuel_icon, text: car.fuel_type },
                { icon: assets.car_icon, text: car.transmission },
                { icon: assets.location_icon, text: car.location },
              ].map(({ icon, text }) => (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6 }}
                  key={icon}
                  className="flex flex-col items-center bg-light p-4 rounded-lg"
                >
                  <img src={icon} alt="" className="h-5 mb-2" />
                  {text}
                </motion.div>
              ))}
            </div>

            {/* Description */}
            <div>
              <h1 className="text-xl font-medium mb-3">Description</h1>
              <p className="text-gray-500">{car.description}</p>
            </div>

            {/* Features */}
            <div>
              <h1 className="text-xl font-medium mb-3">Features</h1>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  "360° Camera",
                  "Bluetooth",
                  "GPS",
                  "Heated & Ventilated Seats",
                  "Rear View Mirror",
                ].map((item) => (
                  <li key={item} className="flex items-center text-gray-500">
                    <img src={assets.check_icon} className="h-4 mr-2" alt="" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        </motion.div>

        {/* Right: Booking */}
        <motion.form
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          onSubmit={handleSubmit}
          className="shadow-lg h-max sticky top-18 rounded-xl p-6 space-y-6 text-gray-500"
        >
          <p className="flex items-center justify-between text-2xl text-gray-800 font-semibold">
            {currency}
            {car.pricePerDay}{" "}
            <span className="text-base text-gray-400 font-normal">
              {" "}
              per day
            </span>
          </p>

          <hr className="border-borderColor my-6" />

          <div className="flex flex-col gap-2">
            <label htmlFor="pickup-date">Pickup Date</label>
            <input
              type="date"
              className="border border-borderColor px-3 py-2 rounded-lg"
              id="pickup-date"
              min={today}
              value={pickupDate}
              onChange={(event) => {
                const nextPickupDate = event.target.value;
                setPickupDate(nextPickupDate);
                if (returnDate && returnDate <= nextPickupDate) {
                  setReturnDate("");
                }
              }}
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="return-date">Return Date</label>
            <input
              type="date"
              className="border border-borderColor px-3 py-2 rounded-lg"
              id="return-date"
              min={minimumReturnDate}
              value={returnDate}
              onChange={(event) => setReturnDate(event.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            disabled={isBooking || !car.isAvailable}
            aria-busy={isBooking}
            className="w-full rounded-xl bg-primary py-3 font-medium text-white transition-colors duration-200 hover:bg-primary-dull focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-primary"
          >
            {isBooking ? (
              <span className="flex items-center justify-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white"
                />
                Booking...
              </span>
            ) : car.isAvailable ? (
              "Book Now"
            ) : (
              "Unavailable"
            )}
          </button>

          <p className="text-center text-sm text-gray-500">
            No credit card is required to reserve!
          </p>

          {!car.isAvailable && (
            <p className="text-center text-sm text-red-500">
              This car is currently unavailable.
            </p>
          )}
        </motion.form>
      </div>
    </div>
  ) : (
    <div className="px-6 py-16 text-center">
      <h1 className="text-2xl font-semibold">Car not found</h1>
      <Link to="/cars" className="mt-4 inline-block text-primary underline">
        Browse Cars
      </Link>
    </div>
  );
};

export default CarDetails;
