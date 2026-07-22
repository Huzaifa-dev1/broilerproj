import { NavLink, useNavigate, useLocation } from "react-router-dom";

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <header className="fixed top-0 left-0 right-0 z-50">
      {/* Glass background */}
      <div className="backdrop-blur-xl bg-black/15 border-b border-white/15">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center gap-4">

          {/* 🔙 BACK BUTTON (hide on home) */}
          {location.pathname !== "/" && (
            <button
              onClick={() => navigate(-1)}
              className="px-3 py-2 rounded-lg bg-white/10 text-white text-sm hover:bg-white/20 transition"
            >
              ← Back
            </button>
          )}

          {/* 🏠 LOGO (clickable → home) */}
          <NavLink to="/" className="flex items-center gap-3 min-w-[220px]">
            <div className="w-10 h-10 rounded-xl bg-black/70 text-white grid place-items-center font-extrabold">
              PF
            </div>
            <div className="leading-tight">
              <p className="font-bold text-white drop-shadow">
                PoultryFarm AI
              </p>
              <p className="text-xs text-white/70 -mt-1 drop-shadow">
                Smart Farm Management
              </p>
            </div>
          </NavLink>

          {/* CENTER: Ticker */}
          <div className="flex-1 flex justify-center overflow-hidden">
            <div className="ticker max-w-xl">
              <div className="ticker-track">
                <span className="ticker-text">
                  Smart Poultry Monitoring • AI Chick Counting • IoT Temperature Tracking • Inventory & Reports •
                </span>
                <span className="ticker-text">
                  Smart Poultry Monitoring • AI Chick Counting • IoT Temperature Tracking • Inventory & Reports •
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT ACTIONS */}
          <div className="flex items-center gap-3 min-w-[320px] justify-end">

            {/* 🐥 Chick Count Module */}
            {/* <NavLink
              to="/chick-count"
              className="px-4 py-2 rounded-xl bg-white/10 text-white text-sm font-semibold hover:bg-white/20 transition"
            >
              Chick Count
            </NavLink> */}

            {/* 🔐 Login */}
            <NavLink
              to="/auth"
              state={{ mode: "login" }}
              className="px-4 py-2 rounded-xl bg-white/10 text-white text-sm font-semibold hover:bg-white/20 transition"
            >
              Login
            </NavLink>

            <NavLink
  to="/about"
  className="px-4 py-2 rounded-xl bg-white/10 text-white text-sm font-semibold hover:bg-white/20 transition"
>
  About Us
</NavLink>

            {/* ✨ Get Started (Signup) */}
            <NavLink
              to="/auth"
              state={{ mode: "signup" }}
              className="px-4 py-2 rounded-xl bg-white text-black font-semibold hover:opacity-90 transition"
            >
              Get Started
            </NavLink>

          </div>
        </div>
      </div>
    </header>
  );
}
