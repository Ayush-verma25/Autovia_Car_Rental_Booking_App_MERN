import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Title from "../components/Title";
import { assets } from "../assets/assets";
import Carcard from "../components/Carcard";
import { useAppContext } from "../context/AppContext";
import toast from "react-hot-toast";
import { motion } from "motion/react";

const Cars = () => {
  const { cars, axios, setPickupDate, setReturnDate } = useAppContext();
  const [searchParams] = useSearchParams();
  const pickupLocation = searchParams.get("pickupLocation");
  const pickupDate = searchParams.get("pickupDate");
  const returnDate = searchParams.get("returnDate");
  const [input, setInput] = useState("");
  const [availabilityResult, setAvailabilityResult] = useState(null);
  const hasSearchData = Boolean(pickupLocation && pickupDate && returnDate);
  const searchKey = new URLSearchParams({
    pickupLocation: pickupLocation || "",
    pickupDate: pickupDate || "",
    returnDate: returnDate || "",
  }).toString();

  useEffect(() => {
    setPickupDate(pickupDate || "");
    setReturnDate(returnDate || "");
  }, [pickupDate, returnDate, setPickupDate, setReturnDate]);

  useEffect(() => {
    if (!hasSearchData) return;

    const controller = new AbortController();
    const fetchAvailableCars = async () => {
      try {
        const { data } = await axios.post(
          "/api/bookings/check-availability",
          { location: pickupLocation, pickupDate, returnDate },
          { signal: controller.signal },
        );

        if (!data.success) {
          throw new Error(data.message || "Failed to check car availability.");
        }

        if (!Array.isArray(data.availableCars)) {
          throw new Error("The availability response was invalid.");
        }

        setAvailabilityResult({
          key: searchKey,
          cars: data.availableCars,
        });
        if (data.availableCars.length === 0) {
          toast.error(
            "No cars are available for the selected location and dates.",
          );
        }
      } catch (error) {
        if (controller.signal.aborted) return;

        toast.error(error.response?.data?.message || error.message);
        setAvailabilityResult({ key: searchKey, cars: [], failed: true });
      }
    };

    fetchAvailableCars();
    return () => controller.abort();
  }, [axios, hasSearchData, pickupLocation, pickupDate, returnDate, searchKey]);

  const hasAvailabilityResult = availabilityResult?.key === searchKey;
  const isCheckingAvailability = hasSearchData && !hasAvailabilityResult;
  const availabilityFailed = hasAvailabilityResult && availabilityResult.failed;
  const availableCars = hasSearchData
    ? hasAvailabilityResult
      ? availabilityResult.cars
      : []
    : cars.filter((car) => car.isAvailable !== false);
  const searchText = input.trim().toLowerCase();
  const filteredCars = availableCars.filter((car) => {
    const searchableText = [
      car.brand,
      car.model,
      car.category,
      car.fuel_type,
      car.transmission,
      car.location,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return searchableText.includes(searchText);
  });
  const statusMessage = isCheckingAvailability
    ? "Checking availability..."
    : filteredCars.length
      ? `Showing ${filteredCars.length} ${
          filteredCars.length === 1 ? "car" : "cars"
        }`
      : availabilityFailed
        ? "Unable to check availability right now."
        : "No cars match your search.";

  return (
    <main className="min-h-screen bg-white">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        viewport={{ once: true }}
        className="bg-light px-4 py-16 text-center md:py-20"
      >
        <Title
          title="Available Cars"
          subTitle="Browse our selection of premium vehicles, ready for your next adventure."
        />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.6 }}
          viewport={{ once: true }}
          className="mx-auto mt-8 flex h-12 w-full max-w-xl items-center gap-3 rounded-full border border-gray-200 bg-white px-5 shadow-sm transition focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15"
        >
          <img
            src={assets.search_icon}
            alt=""
            aria-hidden="true"
            className="h-5 w-5 shrink-0 opacity-60"
          />
          <input
            onChange={(event) => setInput(event.target.value)}
            value={input}
            type="text"
            aria-label="Search cars"
            placeholder="Search by brand, model, or features"
            className="h-full w-full bg-transparent text-sm text-gray-700 outline-none placeholder:text-gray-400"
          />
          <img
            src={assets.filter_icon}
            alt=""
            aria-hidden="true"
            className="h-5 w-5 shrink-0 opacity-60"
          />
        </motion.div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ delay: 0.6, duration: 0.6 }}
        viewport={{ once: true }}
        className="mx-auto max-w-7xl px-4 py-10 sm:px-6 md:py-14 lg:px-8"
      >
        <p
          aria-live="polite"
          className={`mb-6 text-sm ${
            filteredCars.length || isCheckingAvailability
              ? "text-gray-500"
              : "rounded-xl border border-gray-200 bg-gray-50 px-5 py-10 text-center text-gray-600"
          }`}
        >
          {statusMessage}
        </p>

        {filteredCars.length > 0 && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {filteredCars.map((car, index) => (
              <motion.div
                key={car._id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * index, duration: 0.6 }}
                viewport={{ once: true, amount: 0.15 }}
              >
                <Carcard car={car} />
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </main>
  );
};

export default Cars;
