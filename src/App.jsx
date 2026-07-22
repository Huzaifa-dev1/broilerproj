import { Routes, Route, Navigate, useLocation } from "react-router-dom";

import Navbar from "./components/frontpage/Navbar.jsx";
import HeroSection from "./components/frontpage/HeroSection.jsx";
import AuthPage from "./pages/auth/AuthPage.jsx";
import ChickCountModule from "./pages/ChickCountModule.jsx";
import Footer from "./components/frontpage/Footer.jsx";
import AboutUs from "./components/frontpage/AboutUs.jsx";
import PricePrediction from "./pages/user/PricePrediction";

import AdminLogin from "./pages/admin/AdminLogin.jsx";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import AdminProtectedRoute from "./pages/admin/AdminProtectedRoute.jsx";
import UserDashboard from "./pages/user/UserDashboard.jsx";
import DailyReport from "./pages/user/DailyReport.jsx";

export default function App() {
  const location = useLocation();
  const isAdminPage = location.pathname.startsWith("/admin");

  return (
    <div className="min-h-screen bg-[#0b0f14] text-white">
      {!isAdminPage && <Navbar />}

      <div className={!isAdminPage ? "pt-5" : ""}>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<HeroSection />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/about" element={<AboutUs />} />

          {/* User routes */}
          <Route path="/user/dashboard" element={<UserDashboard />} />
          <Route path="/user/daily-report" element={<DailyReport />} />
          <Route path="/chick-count" element={<ChickCountModule />} />

          <Route
            path="/user/price-prediction"
            element={<PricePrediction />}
          />

          {/* Admin routes */}
          <Route
            path="/admin"
            element={<Navigate to="/admin/login" replace />}
          />

          <Route path="/admin/login" element={<AdminLogin />} />

          <Route
            path="/admin/dashboard"
            element={
              <AdminProtectedRoute>
                <AdminDashboard />
              </AdminProtectedRoute>
            }
          />
        </Routes>
      </div>

      {!isAdminPage && <Footer />}
    </div>
  );
}