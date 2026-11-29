import { lazy, Suspense } from "react";
import { useLocation, Routes, Route } from "react-router-dom";
import Loader from "./components/Loader";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import { Toaster } from "react-hot-toast";
import { useAppContext } from "./context/AppContext";

const Home = lazy(() => import("./pages/Home"));
const CarDetails = lazy(() => import("./pages/CarDetails"));
const Cars = lazy(() => import("./pages/Cars"));
const MyBookings = lazy(() => import("./pages/MyBookings"));
const Layout = lazy(() => import("./pages/owner/Layout"));
const Dashboard = lazy(() => import("./pages/owner/Dashboard"));
const Addcar = lazy(() => import("./pages/owner/Addcar"));
const ManageCars = lazy(() => import("./pages/owner/ManageCars"));
const ManageBookings = lazy(() => import("./pages/owner/ManageBookings"));
const Login = lazy(() => import("./components/Login"));

const App = () => {
  const { showLogin } = useAppContext();
  const isOwnerPath = useLocation().pathname.startsWith("/owner");

  return (
    <>
      <Toaster />
      {showLogin && (
        <Suspense fallback={null}>
          <Login />
        </Suspense>
      )}

      {!isOwnerPath && <Navbar />}

      <Suspense fallback={<Loader />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/car-details/:id" element={<CarDetails />} />
          <Route path="/cars" element={<Cars />} />
          <Route path="/my-bookings" element={<MyBookings />} />
          <Route path="/owner" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="add-car" element={<Addcar />} />
            <Route path="manage-cars" element={<ManageCars />} />
            <Route path="manage-bookings" element={<ManageBookings />} />
          </Route>
        </Routes>
      </Suspense>

      {!isOwnerPath && <Footer />}
    </>
  );
};

export default App;
