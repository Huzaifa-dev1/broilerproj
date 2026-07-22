import { NavLink } from "react-router-dom";

export default function HeroContent() {
  return (
    <div className="relative z-10 flex items-center">
      <div className="max-w-6xl mx-auto px-4 w-full py-20 md:py-28">
        <div className="animate-fadeInUp">
          <div className="max-w-xl text-white">
            {/* Badge */}
            <p
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full
                         bg-white/10 border border-white/20 text-xs font-semibold tracking-wide
                         hover:bg-white/15 transition"
            >
              AI + IoT Smart Farming
            </p>

            {/* ✅ Heading (2 rows only) */}
            <h1 className="mt-5 text-4xl md:text-6xl font-extrabold leading-tight drop-shadow">
              Poultry Farm Management
              <span className="block text-white/85">made intelligent.</span>
            </h1>

            {/* Description */}
            <p className="mt-4 text-white/85 leading-relaxed max-w-lg">
              Monitor temperature, track reports, manage inventory and use AI
              modules like chick counting — all in one platform.
            </p>

            {/* Buttons */}
            <div className="mt-7 flex flex-wrap gap-3">
              <NavLink
                to="/auth"
                state={{ mode: "signup" }}
                className="px-6 py-3 rounded-xl font-semibold
                           bg-white text-black
                           hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/30
                           transition-all duration-300"
              >
                Create Account
              </NavLink>

              <NavLink
                to="/auth"
                state={{ mode: "login" }}
                className="px-6 py-3 rounded-xl font-semibold
                           bg-[#1d2b44] text-white border border-white/15
                           hover:bg-[#243758] hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/30
                           transition-all duration-300"
              >
                Login
              </NavLink>
            </div>

            {/* Mini cards */}
            <div className="mt-10 grid grid-cols-3 gap-3">
              <div
                className="rounded-2xl p-4 bg-white/10 border border-white/20
                           hover:bg-white/15 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/25
                           transition-all duration-300"
              >
                <p className="text-2xl font-extrabold text-white">24/7</p>
                <p className="text-xs text-white/80">Monitoring</p>
              </div>

              <NavLink
                to="/chick-count"
                className="block rounded-2xl p-4 bg-white/10 border border-white/20
                           hover:bg-white/15 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/25
                           transition-all duration-300"
              >
                <p className="text-2xl font-extrabold text-white">AI</p>
                <p className="text-xs text-white/80">Chick Count</p>
              </NavLink>

              <div
                className="rounded-2xl p-4 bg-white/10 border border-white/20
                           hover:bg-white/15 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/25
                           transition-all duration-300"
              >
                <p className="text-2xl font-extrabold text-white">Smart</p>
                <p className="text-xs text-white/80">Reports</p>
              </div>
            </div>

            <p className="mt-6 text-xs text-white/60">
              Tip: Open the AI Chick Count module from the card above.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
