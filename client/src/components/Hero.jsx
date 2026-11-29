import { useState } from "react";
import { assets, cityList } from "../assets/assets";
import { useAppContext } from "../context/AppContext";
import toast from "react-hot-toast";
import { motion } from "motion/react";

const formatDateInput = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const today = formatDateInput(new Date());

const Hero = () => {
  const {
    pickupDate,
    setPickupDate,
    returnDate,
    setReturnDate,
    navigate,
  } = useAppContext();
  const [pickupLocation, setPickupLocation] = useState("");

  const handlePickupDateChange = (event) => {
    const nextPickupDate = event.target.value;
    setPickupDate(nextPickupDate);

    if (returnDate && returnDate <= nextPickupDate) {
      setReturnDate("");
    }
  };

  const handleSearch = (event) => {
    event.preventDefault();

    if (!pickupDate || !returnDate || returnDate <= pickupDate) {
      toast.error("Return date must be after the pickup date.");
      return;
    }

    const params = new URLSearchParams({
      pickupLocation,
      pickupDate,
      returnDate,
    });

    navigate(`/cars?${params.toString()}`);
    window.scrollTo(0, 0);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8 }}
      className="flex min-h-[calc(100svh-5.75rem)] flex-col items-center justify-center gap-8 bg-light px-4 py-10 text-center md:gap-10"
    >
      <motion.h1
        initial={{ y: 50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className="text-4xl font-semibold md:text-5xl"
      >
        Luxury Cars on Rent
      </motion.h1>
      <p className="-mt-5 max-w-xl text-sm text-gray-600 md:-mt-7 md:text-base">
        Find the right car for every journey, with easy booking and flexible
        pickup.
      </p>

      <motion.form
        initial={{ scale: 0.95, opacity: 0, y: 50 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        onSubmit={handleSearch}
        className="flex w-full max-w-80 flex-col items-start justify-between rounded-2xl bg-white p-6 shadow-[0px_8px_20px_rgba(0,0,0,0.1)] md:max-w-200 md:flex-row md:items-center md:rounded-full"
      >
        <div className="flex flex-col md:flex-row items-start md:items-center gap-10 min-md:ml-8">
          <div className="flex flex-col items-start gap-2">
            <label htmlFor="pickup-location">Pickup Location</label>
            <select
              id="pickup-location"
              required
              value={pickupLocation}
              onChange={(event) => setPickupLocation(event.target.value)}
            >
              <option value="">Pickup Location</option>
              {cityList.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col items-start gap-2">
            <label htmlFor="pickup-date">Pick-up Date</label>
            <input
              value={pickupDate}
              type="date"
              id="pickup-date"
              min={today}
              className="text-sm text-gray-500"
              required
              onChange={handlePickupDateChange}
            />
          </div>
          <div className="flex flex-col items-start gap-2">
            <label htmlFor="return-date">Return Date</label>
            <input
              value={returnDate}
              onChange={(event) => setReturnDate(event.target.value)}
              type="date"
              id="return-date"
              min={pickupDate || today}
              className="text-sm text-gray-500"
              required
            />
          </div>
        </div>
        <motion.button
          type="submit"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="flex cursor-pointer items-center justify-center gap-1 rounded-full bg-primary px-9 py-3 text-white hover:bg-primary-dull focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary max-sm:mt-4"
        >
          <img src={assets.search_icon} alt="" className="brightness-300" />
          Search
        </motion.button>
      </motion.form>

      <motion.img
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.6 }}
        src={assets.main_car}
        alt="Luxury car"
        className="max-h-40 w-full max-w-4xl object-contain sm:max-h-52 md:max-h-72"
      />
    </motion.div>
  );
};

export default Hero;
