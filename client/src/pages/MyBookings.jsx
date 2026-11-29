import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { assets } from "../assets/assets";
import Loader from "../components/Loader";
import Title from "../components/Title";
import { useAppContext } from "../context/AppContext";
import toast from "react-hot-toast";
import { motion } from "motion/react";

const formatDate = (date) =>
  typeof date === "string" ? date.slice(0, 10) : "—";

const statusStyles = {
  pending: "bg-yellow-100 text-yellow-700",
  confirmed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
};

const MyBookings = () => {
  const { currency, axios, user, token, authStatus, fetchUser, setShowLogin } = useAppContext();
  const [bookingResult, setBookingResult] = useState(null);

  useEffect(() => {
    if (!user) return undefined;

    let isCurrent = true;
    const fetchMyBookings = async () => {
      try {
        const { data } = await axios.get("/api/bookings/user");
        if (!data.success) {
          throw new Error(data.message || "Unable to load your bookings.");
        }
        if (!Array.isArray(data.bookings)) {
          throw new Error("The bookings response was invalid.");
        }

        if (isCurrent) {
          setBookingResult({
            userId: user._id,
            bookings: data.bookings,
            failed: false,
          });
        }
      } catch (error) {
        if (isCurrent) {
          toast.error(error.response?.data?.message || error.message);
          setBookingResult({ userId: user._id, bookings: [], failed: true });
        }
      }
    };

    fetchMyBookings();
    return () => {
      isCurrent = false;
    };
  }, [axios, user]);

  const hasLoadedBookings = Boolean(
    user?._id && bookingResult && bookingResult.userId === user._id,
  );
  const bookings = hasLoadedBookings ? bookingResult.bookings : [];

  if (!token) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="px-6 py-16 text-center"
      >
        <Title
          title="My Bookings"
          subTitle="Sign in to view your bookings."
          align="left"
        />
        <button
          type="button"
          onClick={() => setShowLogin(true)}
          className="mt-6 rounded-md bg-primary px-5 py-2.5 font-medium text-white hover:bg-primary-dull"
        >
          Sign in
        </button>
      </motion.div>
    );
  }

  if (authStatus === "error") {
    return <p className="p-8">Could not load your profile. <button className="underline" onClick={fetchUser}>Retry</button></p>;
  }

  if (!user || !hasLoadedBookings) {
    return <Loader />;
  }

  return (
    <motion.main
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="mx-auto mt-16 w-full max-w-7xl px-6 text-sm md:px-16 lg:px-24 xl:px-32"
    >
      <Title
        title="My Bookings"
        subTitle="View and manage all your car bookings."
        align="left"
      />

      {bookingResult.failed ? (
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-8 rounded-lg border border-red-200 bg-red-50 px-5 py-6 text-center text-red-600"
        >
          Could not load your bookings. Please try again later.
        </motion.p>
      ) : bookings.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-8 rounded-lg border border-borderColor bg-gray-50 px-5 py-10 text-center text-gray-500"
        >
          <p>You have no bookings yet.</p>
          <Link
            to="/cars"
            className="mt-3 inline-block font-medium text-primary hover:underline"
          >
            Browse cars
          </Link>
        </motion.div>
      ) : (
        <div className="mt-8 space-y-5">
          {bookings.map((booking, index) => {
            const car = booking.car;
            const status = booking.status || "pending";

            return (
              <motion.article
                key={booking._id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.4,
                  delay: Math.min(index * 0.08, 0.32),
                  ease: "easeOut",
                }}
                className="grid grid-cols-1 gap-6 rounded-xl border border-borderColor bg-white p-5 shadow-sm transition-shadow hover:shadow-md md:grid-cols-4 md:p-6"
              >
                <div className="md:col-span-1">
                  {car && (
                    <>
                      <div className="mb-3 overflow-hidden rounded-md">
                        <img
                          src={car.image}
                          alt={`${car.brand} ${car.model}`}
                          className="aspect-video h-auto w-full object-cover"
                        />
                      </div>
                      <p className="mt-2 text-lg font-medium">
                        {car.brand} {car.model}
                      </p>
                      <p className="text-gray-500">
                        {car.year} • {car.category} • {car.location}
                      </p>
                    </>
                  )}
                  {!car && (
                    <p className="font-medium text-gray-500">
                      Car details are unavailable.
                    </p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <div className="flex items-center gap-2">
                    <p className="rounded bg-light px-3 py-1.5">
                      Booking #{index + 1}
                    </p>
                    <p
                      className={`rounded-full px-3 py-1 text-xs capitalize ${
                        statusStyles[status] || "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {status}
                    </p>
                  </div>

                  <div className="mt-3 flex items-start gap-2">
                    <img
                      src={assets.calendar_icon_colored}
                      alt=""
                      className="mt-1 h-4 w-4"
                    />
                    <div>
                      <p className="text-gray-500">Rental Period</p>
                      <p>
                        {formatDate(booking.pickupDate)} to{" "}
                        {formatDate(booking.returnDate)}
                      </p>
                    </div>
                  </div>

                  {car?.location && (
                    <div className="mt-3 flex items-start gap-2">
                      <img
                        src={assets.location_icon_colored}
                        alt=""
                        className="mt-1 h-4 w-4"
                      />
                      <div>
                        <p className="text-gray-500">Pickup Location</p>
                        <p>{car.location}</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col justify-between gap-6 md:col-span-1">
                  <div className="text-right text-sm text-gray-500">
                    <p>Total Price</p>
                    <p className="text-2xl font-semibold text-primary">
                      {currency}
                      {booking.price}
                    </p>
                    <p>Booked on {formatDate(booking.createdAt)}</p>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </motion.main>
  );
};

export default MyBookings;
