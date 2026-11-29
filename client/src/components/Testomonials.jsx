import Title from "./Title";
import { assets } from "../assets/assets";
import { motion } from "motion/react";

const Testomonials = () => {
  const testimonials = [
    {
      name: "Emma Rodriguez",
      location: "Barcelona, Spain",
      image: assets.testimonial_image_1,
      testimonial:
        "I've rented cars from various companies, but the experience with Autovia was exceptional!",
    },
    {
      name: "Liam John",
      location: "New York, USA",
      image: assets.testimonial_image_2,
      testimonial:
        "Autovia made my trip so much easier. The car was delivered right to my door, and the customer service was fantastic!",
    },
    {
      name: "Johnson Lee",
      location: "Seoul, South Korea",
      image: assets.user_profile,
      testimonial:
        "I highly recommend Autovia! Their fleet is amazing, and I always feel like I'm getting the best deal with excellent service.",
    },
  ];

  return (
    <div className="py-28 px-6 md:px-16 lg:px-24 xl:px-44">
      <Title
        title="What Our Customers Say"
        subTitle="Discover why drivers choose Autovia for reliable car rentals and attentive service."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 mt-18">
        {testimonials.map((testimonial, index) => (
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: index * 0.2, ease: "easeOut" }}
            viewport={{ once: true, amount: 0.3 }}
            key={testimonial.name}
            className="bg-white p-6 rounded-xl shadow-lg hover:-translate-y-1 transition-all duration-500"
          >
            <div className="flex items-center gap-3">
              <img
                className="w-12 h-12 rounded-full"
                src={testimonial.image}
                alt={testimonial.name}
              />
              <div>
                <p className="text-xl">{testimonial.name}</p>
                <p className="text-gray-500">{testimonial.location}</p>
              </div>
            </div>
            <div
              className="mt-4 flex items-center gap-1"
              role="img"
              aria-label="5 out of 5 stars"
            >
              {Array.from({ length: 5 }, (_, starIndex) => (
                <img
                  key={starIndex}
                  src={assets.star_icon}
                  alt=""
                  aria-hidden="true"
                />
              ))}
            </div>
            <blockquote className="mt-4 max-w-90 font-light text-gray-500">
              {testimonial.testimonial}
            </blockquote>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default Testomonials;
