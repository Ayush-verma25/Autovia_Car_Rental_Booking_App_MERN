import React, { useEffect, useRef, useState } from "react";
import { assets, ownerMenuLinks } from "../../assets/assets";
import { NavLink } from "react-router-dom";
import { useAppContext } from "../../context/AppContext";
import toast from "react-hot-toast";

const Sidebar = () => {
  const { user, axios, setUser, generation } = useAppContext();
  const [image, setImage] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const previewUrlRef = useRef("");

  useEffect(
    () => () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    },
    [],
  );

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      toast.error("Images must be 4 MB or smaller.");
      return;
    }

    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
    }

    const nextPreviewUrl = URL.createObjectURL(file);
    previewUrlRef.current = nextPreviewUrl;
    setPreviewUrl(nextPreviewUrl);
    setImage(file);
  };

  const updateImage = async () => {
    if (!image || isUploading) return;

    const session = generation.current;
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", image);

      const { data } = await axios.post(
        "/api/owner/update-image",
        formData,
      );

      if (session !== generation.current) return;
      if (data.success) {
        setUser((current) => current && ({ ...current, image: data.image }));
        toast.success(data.message);
        setImage(null);
        setPreviewUrl("");
        if (previewUrlRef.current) {
          URL.revokeObjectURL(previewUrlRef.current);
          previewUrlRef.current = "";
        }
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="relative min-h-screen md:flex flex-col items-center pt-8 max-w-13 md:max-w-60 w-full border-r border-borderColor text-sm">
      <div className="group relative">
        <label htmlFor="image">
          <input
            disabled={isUploading}
            type="file"
            id="image"
            accept="image/*"
            className="peer sr-only"
            aria-label="Change profile image"
            onChange={handleImageChange}
          />
          <img
            src={
              previewUrl ||
              user?.image ||
              "https://images.unsplash.com/photo-1633332755192-727a05c4013d?q=80&w=300"
            }
            alt={`${user?.name || "Owner"} profile`}
            className="h-9 md:h-14 w-9 md:w-14 rounded-full mx-auto peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary"
          />

          <div className="absolute hidden top-0 right-0 left-0 bottom-0 bg-black/10 rounded-full group-hover:flex items-center justify-center cursor-pointer">
            <img src={assets.edit_icon} alt="" />
          </div>
        </label>
      </div>
      {image && (
        <button
          type="button"
          onClick={updateImage}
          disabled={isUploading}
          className="absolute top-0 right-0 flex p-2 gap-1 bg-primary/10 text-primary cursor-pointer"
        >
          {isUploading ? "Saving" : "Save"}
          <img src={assets.check_icon} width={13} alt="" />
        </button>
      )}
      <p className="mt-2 text-base max-md:hidden">{user?.name || "Owner"}</p>

      <div className="w-full">
        {ownerMenuLinks.map((link) => (
          <NavLink
            key={link.path}
            to={link.path}
            end={link.path === "/owner"}
            className={({ isActive }) =>
              `relative flex items-center gap-2 w-full py-3 pl-4 first:mt-6 ${isActive ? "bg-primary/10 text-primary" : "text-gray-600"}`
            }
          >
            {({ isActive }) => (
              <>
                <img src={isActive ? link.coloredIcon : link.icon} alt="" />
                <span className="sr-only md:not-sr-only">{link.name}</span>

                <div
                  className={`${isActive ? "bg-primary" : ""} w-1.5 rounded-l right-0 absolute`}
                ></div>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </div>
  );
};

export default Sidebar;
