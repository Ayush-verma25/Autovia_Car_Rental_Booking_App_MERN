import { useCallback, useEffect, useState } from "react";
import Title from "../../components/owner/Title";
import { useAppContext } from "../../context/AppContext";
import toast from "react-hot-toast";

const ManageBookings = () => {
  const { currency, axios, isOwner } = useAppContext();

  const [bookings, setBookings] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchOwnerBookings = useCallback(async () => {
    try {
      const { data } = await axios.get("/api/bookings/owner");
      if (data.success) {
        setBookings(data.bookings);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    }
  }, [axios]);

  const changeBookingStatus = async (bookingId, status) => {
    if (isLoading) return;

    setIsLoading(true);
    try {
      const { data } = await axios.post("/api/bookings/change-status", {
        bookingId,
        status,
      });
      if (data.success) {
        toast.success(data.message);
        setBookings((currentBookings) =>
          currentBookings.map((booking) =>
            booking._id === bookingId ? { ...booking, status } : booking,
          ),
        );
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOwner) {
      fetchOwnerBookings();
    }
  }, [isOwner, fetchOwnerBookings]);

  return (
    <div className="min-w-0 flex-1 px-4 py-10 md:px-10">
      <Title
        title="Manage Bookings"
        subTitle="Track customer bookings and view their current status."
      />

      <div className="max-w-3xl w-full rounded-md overflow-hidden border border-borderColor mt-6">
        <table className="w-full border-collapse text-left text-sm text-gray-600">
          <thead>
            <tr>
              <th className="p-3 font-medium">Car</th>
              <th className="p-3 font-medium">Date Range</th>
              <th className="p-3 font-medium">Total</th>
              <th className="p-3 font-medium max-md:hidden">Payment</th>
              <th className="p-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {bookings.length === 0 ? (
              <tr className="border-t border-borderColor">
                <td colSpan="5" className="p-6 text-center text-gray-500">
                  No bookings found.
                </td>
              </tr>
            ) : (
              bookings.map((booking) => (
                <tr
                  key={booking._id}
                  className="border-t border-borderColor text-gray-500"
                >
                  <td className="p-3 flex items-center gap-3">
                    {booking.car ? (
                      <>
                        <img
                          src={booking.car.image}
                          alt={`${booking.car.brand} ${booking.car.model}`}
                          className="h-12 w-12 aspect-square rounded-md object-cover"
                        />
                        <p className="font-medium max-md:sr-only">
                          {booking.car.brand} {booking.car.model}
                        </p>
                      </>
                    ) : (
                      <p className="font-medium">Car unavailable</p>
                    )}
                  </td>

                  <td className="p-3 whitespace-nowrap">
                    {booking.pickupDate?.split("T")[0]} to{" "}
                    {booking.returnDate?.split("T")[0]}
                  </td>

                  <td className="p-3">
                    {currency}
                    {booking.price}
                  </td>

                  <td className="p-3 max-md:hidden">
                    <span className="bg-gray-100 px-3 py-1 rounded-full text-xs">
                      Offline
                    </span>
                  </td>

                  <td className="p-3">
                    {booking.status === "pending" ? (
                      <select
                        aria-label="Booking status"
                        value={booking.status}
                        disabled={isLoading}
                        onChange={(event) =>
                          changeBookingStatus(booking._id, event.target.value)
                        }
                        className="px-2 py-1.5 text-gray-500 border border-borderColor rounded-md outline-none disabled:opacity-50"
                      >
                        <option value="pending">Pending</option>
                        <option value="cancelled">Cancelled</option>
                        <option value="confirmed">Confirmed</option>
                      </select>
                    ) : (
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          booking.status === "confirmed"
                            ? "bg-green-100 text-green-500"
                            : "bg-red-100 text-red-500"
                        }`}
                      >
                        {booking.status.charAt(0).toUpperCase() +
                          booking.status.slice(1)}
                      </span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ManageBookings;
