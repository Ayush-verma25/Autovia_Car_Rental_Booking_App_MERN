import { assets } from "../assets/assets";
import { motion } from "motion/react";
import { useNavigate } from "react-router-dom";
import { useState } from "react";
import { useAppContext } from "../context/AppContext";
import toast from "react-hot-toast";

const Banner = () => {
  const navigate = useNavigate();
  const { generation, axios, isOwner, setIsOwner, setShowLogin, user } = useAppContext();
  const [isSettingUpOwner, setIsSettingUpOwner] = useState(false);

  const handleListCar = async () => {
    if (!user) {
      setShowLogin(true);
      return;
    }

    if (isOwner) {
      navigate("/owner/add-car");
      return;
    }

    setIsSettingUpOwner(true);
    const session = generation.current;
    try {
      const { data } = await axios.post("/api/owner/change-role");
      if (session !== generation.current) return;
      if (!data.success) {
        toast.error(data.message);
        return;
      }

      setIsOwner(true);
      toast.success(data.message);
      navigate("/owner/add-car");
    } catch (error) {
      if (session !== generation.current) return;
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setIsSettingUpOwner(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="flex flex-col items-center justify-between overflow-hidden rounded-2xl bg-linear-to-r from-primary to-primary-dull px-8 pt-10 md:mx-auto md:flex-row md:items-start md:pl-14 max-w-6xl"
    >
      <div className="text-white">
        <h2 className="text-3xl font-medium">Do You Own a Luxury Car?</h2>
        <p className="mt-2">
          Monetize your vehicle effortlessly by listing it on Autovia.
        </p>
        <p className="max-w-130">
          We take care of Insurance, driver verification and secure payments -
          so you can earn passive income, stress free.
        </p>

        <motion.button
          type="button"
          onClick={handleListCar}
          disabled={isSettingUpOwner}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          className="mt-4 inline-block cursor-pointer rounded-lg bg-white px-6 py-2 text-sm text-primary transition-all hover:bg-slate-100 disabled:cursor-wait disabled:opacity-70"
        >
          {isSettingUpOwner ? "Setting up..." : "List Your Car"}
        </motion.button>
      </div>

      <motion.img
        initial={{ opacity: 0, y: 50 }}
        whileInView={{ opacity: 1, x: 0, y: 0 }}
        transition={{ duration: 0.6, delay: 0.4 }}
        src={assets.banner_car_image}
        alt="Luxury car"
        className="max-h-45 mt-10"
      />
    </motion.div>
  );
};

export default Banner;
