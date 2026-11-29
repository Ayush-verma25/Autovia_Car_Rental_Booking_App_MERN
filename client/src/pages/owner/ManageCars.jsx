import toast from "react-hot-toast";
import { assets } from "../../assets/assets";
import Title from "../../components/owner/Title";
import { useAppContext } from "../../context/AppContext";
import { useCallback, useEffect, useState } from "react";

const ManageCars = () => {
  const { currency, axios, isOwner } = useAppContext();

  const [cars, setCars] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchOwnerCars = useCallback(async () => {
    try {
      const { data } = await axios.get("/api/owner/cars");
      if (data.success) {
        setCars(data.cars);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    }
  }, [axios]);

  useEffect(() => {
    if (isOwner) {
      fetchOwnerCars();
    }
  }, [isOwner, fetchOwnerCars]);

  const toggleAvailability = async (carId, isAvailable) => {
    if (isLoading) return;

    setIsLoading(true);
    try {
      const { data } = await axios.post("/api/owner/toggle-car", { carId, isAvailable });
      if (data.success) {
        toast.success(data.message);
        setCars((currentCars) =>
          currentCars.map((car) =>
            car._id === carId ? { ...car, isAvailable: data.isAvailable } : car,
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

  const removeCar = async (carId) => {
    if (isLoading) return;
    if (!window.confirm("Are you sure you want to delete this car?")) return;

    setIsLoading(true);
    try {
      const { data } = await axios.delete("/api/owner/delete-car", {
        data: { carId },
      });
      if (data.success) {
        toast.success(data.message);
        setCars((currentCars) =>
          currentCars.filter((car) => car._id !== carId),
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

  return (
    <div className="min-w-0 flex-1 px-4 py-10 md:px-10">
      <Title
        title="Manage Cars"
        subTitle="Review your listed cars and check their availability."
      />

      <div className="max-w-3xl w-full rounded-md overflow-hidden border border-borderColor mt-6">
        <table className="w-full border-collapse text-left text-sm text-gray-600">
          <thead>
            <tr>
              <th className="p-3 font-medium">Car</th>
              <th className="p-3 font-medium max-md:hidden">Category</th>
              <th className="p-3 font-medium">Price</th>
              <th className="p-3 font-medium max-md:hidden">Status</th>
              <th className="p-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {cars.length === 0 ? (
              <tr className="border-t border-borderColor">
                <td colSpan="5" className="p-6 text-center text-gray-500">
                  No cars listed yet.
                </td>
              </tr>
            ) : (
              cars.map((car) => (
                <tr key={car._id} className="border-t border-borderColor">
                  <td className="p-3 flex items-center gap-3">
                    <img
                      src={car.image}
                      alt={`${car.brand} ${car.model}`}
                      className="h-12 w-12 aspect-square rounded-md object-cover"
                    />

                    <div>
                      <p className="font-medium max-md:text-xs">
                        {car.brand} {car.model}
                      </p>
                      <p className="text-xs text-gray-500 max-md:hidden">
                        {car.seating_capacity} • {car.transmission}
                      </p>
                    </div>
                  </td>

                  <td className="p-3 max-md:hidden">{car.category}</td>
                  <td className="p-3">
                    {currency}
                    {car.pricePerDay}/day
                  </td>

                  <td className="p-3 max-md:hidden">
                    <span
                      className={`px-3 py-1 rounded-full text-xs ${
                        car.isAvailable
                          ? "bg-green-100 text-green-500"
                          : "bg-red-100 text-red-500"
                      }`}
                    >
                      {car.isAvailable ? "Available" : "Unavailable"}
                    </span>
                  </td>

                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleAvailability(car._id, !car.isAvailable)}
                        disabled={isLoading}
                        className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-gray-100 disabled:opacity-50"
                        aria-label={
                          car.isAvailable
                            ? "Mark car unavailable"
                            : "Mark car available"
                        }
                      >
                        <img
                          src={
                            car.isAvailable
                              ? assets.eye_close_icon
                              : assets.eye_icon
                          }
                          alt=""
                          className="h-8 w-8"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeCar(car._id)}
                        disabled={isLoading}
                        className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-gray-100 disabled:opacity-50"
                        aria-label="Remove car"
                      >
                        <img
                          src={assets.delete_icon}
                          alt=""
                          className="h-8 w-8"
                        />
                      </button>
                    </div>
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

export default ManageCars;
