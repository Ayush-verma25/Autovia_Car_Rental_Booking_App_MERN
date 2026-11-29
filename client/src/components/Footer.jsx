import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { assets } from "../assets/assets";
import { motion } from "motion/react";
import { useAppContext } from "../context/AppContext";
import toast from "react-hot-toast";

const currentYear = new Date().getFullYear();

const Footer = () => {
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
    <motion.footer
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="mt-24 px-6 text-sm text-gray-500 md:px-16 lg:px-24 xl:px-32"
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="flex flex-wrap justify-between items-start gap-8 pb-6 border-borderColor border-b"
      >
        <div>
          <Link to="/" aria-label="Autovia home">
            <motion.img
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              src={assets.logo}
              alt="Autovia"
              className="h-15"
            />
          </Link>

          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            className="max-w-80 mt-3"
          >
            Premium car rental service with a wide selection of luxury and
            everyday vehicles for all your driving needs.
          </motion.p>

          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="mt-6 flex items-center gap-4"
          >
            <img src={assets.facebook_logo} className="w-5 h-5" alt="" />
            <img src={assets.instagram_logo} className="w-5 h-5" alt="" />
            <img src={assets.twitter_logo} className="w-5 h-5" alt="" />
            <a
              href="mailto:info@autovia.com"
              aria-label="Email Autovia"
              className="inline-flex transition-opacity hover:opacity-70"
            >
              <img src={assets.gmail_logo} className="h-5 w-5" alt="" />
            </a>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="flex flex-wrap justify-between w-1/2 gap-8 "
        >
          <div>
            <h2 className="text-base font-medium text-gray-800 uppercase">
              Quick Links
            </h2>
            <ul className="mt-3 flex flex-col gap-1.5">
              <li>
                <Link to="/">Home</Link>
              </li>
              <li>
                <Link to="/cars">Browse Cars</Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={handleListCar}
                  disabled={isSettingUpOwner}
                  className="text-left hover:text-gray-800 disabled:cursor-wait disabled:opacity-70"
                >
                  {isSettingUpOwner ? "Setting up..." : "List Your Car"}
                </button>
              </li>
              <li>
                <span>About Us</span>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-base font-medium text-gray-800 uppercase">
              Resources
            </h2>
            <ul className="mt-3 flex flex-col gap-1.5">
              <li>
                <span>Help Center</span>
              </li>
              <li>
                <span>Terms &amp; Service</span>
              </li>
              <li>
                <span>Privacy Policy</span>
              </li>
              <li>
                <span>Insurance</span>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-base font-medium text-gray-800 uppercase">
              Contact
            </h2>
            <ul className="mt-3 flex flex-col gap-1.5">
              <li>1234 Luxury Driver</li>
              <li>San Francisco, CA 94107</li>
              <li>
                <a href="tel:+12789345607">+1 278 9345607</a>
              </li>
              <li>
                <a href="mailto:info@autovia.com">Info@Autovia.com</a>
              </li>
            </ul>
          </div>
        </motion.div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.6 }}
        className="flex flex-col md:flex-row gap-2 items-center justify-between py-5"
      >
        <p>© {currentYear} Autovia. All rights reserved.</p>
        <ul className="flex items-center gap-4">
          <li>
            <span>Privacy</span>
          </li>
          <li>|</li>
          <li>
            <span>Terms</span>
          </li>
          <li>|</li>
          <li>
            <span>Sitemap</span>
          </li>
        </ul>
      </motion.div>
    </motion.footer>
  );
};

export default Footer;
