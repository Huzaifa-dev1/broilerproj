import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import LoginForm from "../auth/LoginForm";
import SignupForm from "../auth/SignupForm";
import Navbar from "../../components/frontpage/Navbar";
import Footer from "../../components/frontpage/Footer";

export default function AuthPage() {
  const location = useLocation();
  const [mode, setMode] = useState("signup");
  const navigate = useNavigate();

  useEffect(() => {
    if (location.state?.mode === "login") setMode("login");
    if (location.state?.mode === "signup") setMode("signup");
  }, [location.state]);

  return (
    <div className="relative min-h-screen text-[#F4EFE3] overflow-hidden font-sans">
      {/* Fonts + shared keyframes (used by LoginForm/SignupForm too) */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap');

        .font-display { font-family: 'Fraunces', serif; }
        .font-sans { font-family: 'Inter', sans-serif; }

        @keyframes riseGlow {
          0%   { transform: translate(-50%, 6%) scale(0.94); opacity: 0.55; }
          100% { transform: translate(-50%, 0%) scale(1);    opacity: 0.9; }
        }
        @keyframes driftA {
          0%   { transform: translate(0, 0) rotate(0deg); }
          50%  { transform: translate(14px, -22px) rotate(8deg); }
          100% { transform: translate(0, 0) rotate(0deg); }
        }
        @keyframes driftB {
          0%   { transform: translate(0, 0) rotate(0deg); }
          50%  { transform: translate(-18px, -16px) rotate(-6deg); }
          100% { transform: translate(0, 0) rotate(0deg); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .field-in { animation: fadeUp 0.5s ease both; }
        @media (prefers-reduced-motion: reduce) {
          .field-in, .drift-a, .drift-b, .rise-glow { animation: none !important; }
        }
      `}</style>

      {/* Base */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#080C09] via-[#0D1712] to-[#050706]" />

      {/* Dawn horizon glow — the signature element */}
      <div
        className="rise-glow pointer-events-none absolute left-1/2 top-[-10%] -translate-x-1/2 w-[1100px] h-[600px] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(231,169,74,0.20) 0%, rgba(143,174,123,0.10) 45%, transparent 70%)",
          animation: "riseGlow 2.4s ease-out forwards",
        }}
      />
      <div className="pointer-events-none absolute left-0 right-0 top-[38%] h-px bg-gradient-to-r from-transparent via-[#E7A94A]/25 to-transparent" />

      {/* Drifting grain/feather dust */}
      <div className="drift-a pointer-events-none absolute top-[22%] left-[12%] w-2 h-2 rounded-full bg-[#E7A94A]/50" style={{ animation: "driftA 7s ease-in-out infinite" }} />
      <div className="drift-b pointer-events-none absolute top-[65%] left-[8%] w-1.5 h-1.5 rounded-full bg-[#8FAE7B]/50" style={{ animation: "driftB 9s ease-in-out infinite" }} />
      <div className="drift-a pointer-events-none absolute top-[15%] right-[14%] w-1.5 h-1.5 rounded-full bg-[#F4EFE3]/40" style={{ animation: "driftA 8s ease-in-out infinite 1s" }} />
      <div className="drift-b pointer-events-none absolute top-[75%] right-[10%] w-2 h-2 rounded-full bg-[#E7A94A]/40" style={{ animation: "driftB 10s ease-in-out infinite 0.5s" }} />

      <div className="absolute inset-0 bg-black/25" />

      <div className="relative z-10 pt-30">
        <Navbar />
      </div>

      <div className="relative">
        <div className="max-w-7xl mx-auto px-6 py-10">
          <div className="grid lg:grid-cols-[1fr_1.25fr] gap-12 items-start">
            {/* Left: copy */}
            <div className="pt-2 lg:pr-6 field-in">
              <p className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E7A94A]/10 border border-[#E7A94A]/25 text-xs tracking-wide uppercase text-[#E7A94A]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#E7A94A]" />
                PoultryFarm AI · Smart Management
              </p>

              <div className="lg:col-span-2 mb-4 mt-6 text-base">
                <button
                  onClick={() => {
                    if (window.history.length > 1) {
                      navigate(-1);
                    } else {
                      navigate("/");
                    }
                  }}
                  className="inline-flex items-center gap-2 text-[#F4EFE3]/80 hover:text-[#E7A94A] transition-colors"
                >
                  <span className="text-lg leading-none">←</span>
                  Back
                </button>
              </div>

              <h1 className="font-display mt-3 text-4xl md:text-5xl font-semibold leading-[1.1] tracking-tight">
                {mode === "signup" ? (
                  <>Bring your farm <span className="text-[#E7A94A]">online</span></>
                ) : (
                  <>Welcome back <span className="text-[#E7A94A]">home</span></>
                )}
              </h1>

              <p className="mt-4 text-[#F4EFE3]/65 max-w-xl leading-relaxed">
                One platform for daily reports, environment monitoring, inventory control,
                and AI modules like chick counting.
              </p>

              <div className="mt-8 inline-flex items-start gap-3 px-4 py-3 rounded-2xl bg-[#8FAE7B]/8 border border-[#8FAE7B]/20">
                <span className="mt-1 inline-block w-2.5 h-2.5 rounded-full bg-[#8FAE7B]" />
                <div>
                  <p className="font-semibold text-[#F4EFE3]">Quick tip</p>
                  <p className="text-sm text-[#F4EFE3]/65">
                    Use your real farm name and location. You can add sheds/batches later.
                  </p>
                </div>
              </div>
            </div>

            {/* Right: form card */}
            <div className="relative field-in" style={{ animationDelay: "0.1s" }}>
              <div className="rounded-3xl bg-[#0F1712]/70 border border-[#E7A94A]/15 backdrop-blur-xl shadow-[0_25px_90px_rgba(0,0,0,0.6)] overflow-hidden">
                <div className="p-4">
                  <div className="relative grid grid-cols-2 bg-black/25 rounded-2xl p-1 border border-white/5">
                    <div
                      className={`absolute top-1 bottom-1 w-1/2 rounded-xl bg-gradient-to-br from-[#E7A94A] to-[#C98A34] shadow-[0_4px_18px_rgba(231,169,74,0.35)] transition-transform duration-500 ease-in-out ${
                        mode === "signup" ? "translate-x-full" : "translate-x-0"
                      }`}
                    />
                    <button
                      onClick={() => setMode("login")}
                      className={`relative z-10 py-2 rounded-xl font-semibold text-sm transition-colors ${
                        mode === "login" ? "text-[#0D1712]" : "text-[#F4EFE3]/70 hover:text-[#F4EFE3]"
                      }`}
                    >
                      Login
                    </button>
                    <button
                      onClick={() => setMode("signup")}
                      className={`relative z-10 py-2 rounded-xl font-semibold text-sm transition-colors ${
                        mode === "signup" ? "text-[#0D1712]" : "text-[#F4EFE3]/70 hover:text-[#F4EFE3]"
                      }`}
                    >
                      Sign Up
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <div className="h-[70vh] max-h-[640px] overflow-hidden">
                    <div
                      className={`h-full w-[200%] grid grid-cols-2 transition-transform duration-500 ease-in-out ${
                        mode === "signup" ? "-translate-x-1/2" : "translate-x-0"
                      }`}
                    >
                      <div className="h-full overflow-y-auto px-6 md:px-8 pb-24">
                        <div className="field-in pt-2" key={mode === "login" ? "login-visible" : "login-hidden"}>
                          <LoginForm dark />
                        </div>
                      </div>

                      <div className="h-full overflow-y-auto px-6 md:px-8 pb-24">
                        <div className="field-in pt-2" key={mode === "signup" ? "signup-visible" : "signup-hidden"}>
                          <SignupForm dark />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}