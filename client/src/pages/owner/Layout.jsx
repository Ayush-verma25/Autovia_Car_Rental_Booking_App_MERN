import React, { useEffect } from "react";
import NavebarOwner from "../../components/owner/NavebarOwner";
import Sidebar from "../../components/owner/Sidebar";
import { Outlet } from "react-router-dom";
import { useAppContext } from "../../context/AppContext";

const Layout = () => {
  const { isOwner, navigate, authStatus, fetchUser } = useAppContext();

  useEffect(() => {
    if (authStatus === "anonymous" || (authStatus === "ready" && !isOwner)) {
      navigate("/");
    }
  }, [authStatus, isOwner, navigate]);
  if (authStatus === "error") return <p>Could not load your profile. <button onClick={fetchUser}>Retry</button></p>;
  if (authStatus !== "ready" || !isOwner) return null;
  return (
    <div className="flex flex-col">
      <NavebarOwner />
      <div className="flex">
        <Sidebar />
        <Outlet />
      </div>
    </div>
  );
};

export default Layout;
