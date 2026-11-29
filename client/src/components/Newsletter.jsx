import { useState } from "react";
import { motion } from "motion/react";
import toast from "react-hot-toast";

const NewsLetter = () => {
  const [email, setEmail] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    toast("Demo mode: your email address was not saved.");
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      viewport={{ once: true, amount: 0.3 }}
      className="flex flex-col items-center justify-center text-center space-y-2 max-md:px-4 my-10 mb-40"
    >
      <motion.h1
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.6 }}
        className="md:text-4xl text-2xl font-semibold"
      >
        Never Miss a Deal!
      </motion.h1>
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.5 }}
        className="md:text-lg text-gray-500/70 pb-8"
      >
        Subscribe to get the latest Offers, new arrivals, deals and exclusive
        discounts!
      </motion.p>
      <motion.form
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.5 }}
        onSubmit={handleSubmit}
        className="flex h-12 w-full max-w-2xl items-center md:h-13"
      >
        <input
          className="h-full w-full rounded-l-md border border-r-0 border-gray-300 px-3 text-gray-700 outline-none focus-visible:border-primary"
          type="email"
          name="email"
          autoComplete="email"
          aria-label="Email address"
          placeholder="Enter your email address"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <button
          type="submit"
          className="h-full rounded-r-md bg-primary px-8 text-white transition-colors hover:bg-primary-dull focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:px-12"
        >
          Subscribe
        </button>
      </motion.form>
    </motion.div>
  );
};

export default NewsLetter;
