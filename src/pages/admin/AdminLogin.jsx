import { useState } from "react";

import {
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

import {
  doc,
  getDoc,
} from "firebase/firestore";

import {
  auth,
  db,
} from "../../firebase/firebase";

import { useNavigate } from "react-router-dom";

export default function AdminLogin() {
  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);

  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const loginAdmin = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);

      const res = await signInWithEmailAndPassword(
        auth,
        form.email,
        form.password
      );

      const adminSnap = await getDoc(
        doc(
          db,
          "admins",
          res.user.uid
        )
      );

      if (!adminSnap.exists()) {
        await signOut(auth);

        alert(
          "This account is not an admin."
        );

        return;
      }

      navigate("/admin/dashboard");
    } catch (error) {
      console.log(error);

      alert(
        "Invalid admin email or password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-login-page relative flex min-h-screen items-center justify-center overflow-hidden bg-white px-5 py-10 text-[#18211b]">
      {/* SOFT BACKGROUND EFFECTS */}

      <div className="pointer-events-none absolute -right-32 -top-36 h-[430px] w-[430px] rounded-full bg-[#edf4ef] blur-[120px]" />

      <div className="pointer-events-none absolute -bottom-36 -left-32 h-[400px] w-[400px] rounded-full bg-[#fff7ec] blur-[120px]" />

      <div className="relative z-10 w-full max-w-[460px]">
        {/* BACK BUTTON */}

        <button
          type="button"
          onClick={() => navigate("/")}
          className="back-button mb-6 rounded-xl border border-[#dfe5df] bg-white px-4 py-2.5 text-sm font-semibold text-[#4b554e]"
        >
          Back to website
        </button>

        {/* LOGIN CARD */}

        <div className="login-card overflow-hidden rounded-[28px] border border-[#e0e5e0] bg-white">
          <div className="h-1.5 w-full bg-[#2f6b4f]" />

          <div className="p-7 sm:p-9">
            {/* HEADER */}

            <div className="mb-8">
              <div className="inline-flex items-center rounded-full border border-[#cfe0d3] bg-[#eef5f0] px-3.5 py-2">
                <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#2f6b4f]">
                  PoultryFarm AI Admin
                </span>
              </div>

              <h1 className="mt-5 text-3xl font-extrabold tracking-[-0.04em] text-[#18211b] sm:text-[36px]">
                Admin Login
              </h1>

              <p className="mt-3 text-sm leading-6 text-[#6b746d]">
                Sign in to manage approvals, users and poultry farm
                account access.
              </p>
            </div>

            {/* LOGIN FORM */}

            <form
              onSubmit={loginAdmin}
              className="space-y-5"
            >
              {/* EMAIL */}

              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-sm font-semibold text-[#354039]"
                >
                  Email address
                </label>

                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  placeholder="admin@gmail.com"
                  autoComplete="email"
                  className="modern-admin-input mt-2 w-full rounded-xl border border-[#d6ddd7] bg-white px-4 py-3.5 text-[#18211b] outline-none placeholder:text-[#9aa39c]"
                />
              </div>

              {/* PASSWORD */}

              <div>
                <div className="flex items-center justify-between gap-3">
                  <label
                    htmlFor="admin-password"
                    className="block text-sm font-semibold text-[#354039]"
                  >
                    Password
                  </label>

                  <span className="text-xs font-medium text-[#8b948d]">
                    Admin access only
                  </span>
                </div>

                <div className="relative mt-2">
                  <input
                    id="admin-password"
                    name="password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    value={form.password}
                    onChange={handleChange}
                    required
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="modern-admin-input w-full rounded-xl border border-[#d6ddd7] bg-white py-3.5 pl-4 pr-12 text-[#18211b] outline-none placeholder:text-[#9aa39c]"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword(
                        (previousValue) =>
                          !previousValue
                      )
                    }
                    className="password-toggle absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#68726b]"
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    title={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showPassword ? (
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        aria-hidden="true"
                      >
                        <path
                          d="M3 3L21 21"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />

                        <path
                          d="M10.6 10.7C10.2 11.1 10 11.5 10 12C10 13.1 10.9 14 12 14C12.5 14 12.9 13.8 13.3 13.4"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />

                        <path
                          d="M9.2 5.3C10.1 5.1 11 5 12 5C17 5 20.2 9.1 21 12C20.7 13.1 20.1 14.4 19.1 15.5"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />

                        <path
                          d="M6.2 6.2C4.5 7.5 3.4 9.5 3 12C3.8 14.9 7 19 12 19C13.7 19 15.2 18.5 16.5 17.7"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                        />
                      </svg>
                    ) : (
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        aria-hidden="true"
                      >
                        <path
                          d="M3 12C3.8 9.1 7 5 12 5C17 5 20.2 9.1 21 12C20.2 14.9 17 19 12 19C7 19 3.8 14.9 3 12Z"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />

                        <circle
                          cx="12"
                          cy="12"
                          r="3"
                          stroke="currentColor"
                          strokeWidth="1.8"
                        />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* INFORMATION */}

              <div className="rounded-2xl border border-[#ead9bd] bg-[#fff9ef] px-4 py-3.5">
                <p className="text-xs leading-5 text-[#756044]">
                  Your account will be verified against authorized
                  administrator records before dashboard access is
                  granted.
                </p>
              </div>

              {/* LOGIN BUTTON */}

              <button
                type="submit"
                disabled={loading}
                className="admin-login-button flex w-full items-center justify-center rounded-xl px-5 py-3.5 text-sm font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading
                  ? "Checking..."
                  : "Login as Admin"}
              </button>
            </form>

            {/* FOOTER */}

            <div className="mt-7 border-t border-[#edf0ed] pt-5 text-center">
              <p className="text-xs leading-5 text-[#919991]">
                Protected administrative area for PoultryFarm AI.
              </p>
            </div>
          </div>
        </div>
      </div>

      <style>{`
        .admin-login-page {
          font-family:
            Inter,
            ui-sans-serif,
            system-ui,
            -apple-system,
            BlinkMacSystemFont,
            "Segoe UI",
            Roboto,
            Helvetica,
            Arial,
            sans-serif;
        }

        @keyframes cardEntrance {
          from {
            opacity: 0;
            transform: translateY(20px) scale(0.98);
          }

          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @keyframes inputBounce {
          0% {
            transform: translateY(-2px) scale(1);
          }

          45% {
            transform: translateY(-4px) scale(1.005);
          }

          75% {
            transform: translateY(-1px) scale(1);
          }

          100% {
            transform: translateY(-2px) scale(1);
          }
        }

        @keyframes processingPulse {
          0% {
            box-shadow:
              0 8px 22px
              rgba(47, 107, 79, 0.18);
          }

          50% {
            box-shadow:
              0 14px 34px
              rgba(47, 107, 79, 0.3);
          }

          100% {
            box-shadow:
              0 8px 22px
              rgba(47, 107, 79, 0.18);
          }
        }

        .login-card {
          animation:
            cardEntrance
            0.65s
            cubic-bezier(0.22, 1, 0.36, 1)
            both;

          box-shadow:
            0 2px 5px
              rgba(30, 46, 35, 0.05),
            0 22px 60px
              rgba(30, 46, 35, 0.11);

          transition:
            transform 0.3s ease,
            box-shadow 0.3s ease,
            border-color 0.3s ease;
        }

        .login-card:hover {
          transform: translateY(-3px);
          border-color: #cbd8ce;

          box-shadow:
            0 4px 10px
              rgba(30, 46, 35, 0.06),
            0 28px 70px
              rgba(30, 46, 35, 0.13);
        }

        .back-button {
          box-shadow:
            0 4px 14px
            rgba(30, 46, 35, 0.06);

          transition:
            transform 0.22s ease,
            background 0.22s ease,
            border-color 0.22s ease,
            color 0.22s ease,
            box-shadow 0.22s ease;
        }

        .back-button:hover {
          transform: translateY(-2px);
          background: #f6f9f6;
          border-color: #9eb6a4;
          color: #2f6b4f;

          box-shadow:
            0 8px 20px
            rgba(30, 46, 35, 0.1);
        }

        .back-button:active {
          transform:
            translateY(0)
            scale(0.98);
        }

        .modern-admin-input {
          box-shadow:
            0 1px 2px
            rgba(16, 24, 40, 0.03);

          transition:
            transform 0.22s ease,
            border-color 0.22s ease,
            box-shadow 0.22s ease,
            background 0.22s ease;
        }

        .modern-admin-input:hover {
          transform: translateY(-2px);
          border-color: #9bb6a2;

          box-shadow:
            0 7px 18px
            rgba(47, 107, 79, 0.08);
        }

        .modern-admin-input:focus {
          transform: translateY(-2px);
          border-color: #2f6b4f;
          background: #ffffff;

          box-shadow:
            0 0 0 4px #eaf3ed,
            0 8px 20px
              rgba(47, 107, 79, 0.12);

          animation:
            inputBounce
            0.35s ease;
        }

        .password-toggle {
          transition:
            color 0.2s ease,
            background 0.2s ease,
            transform 0.2s ease;
        }

        .password-toggle:hover {
          color: #2f6b4f;
          background: #eef5f0;
        }

        .password-toggle:active {
          transform:
            translateY(-50%)
            scale(0.92);
        }

        .password-toggle:focus-visible {
          outline: 2px solid #2f6b4f;
          outline-offset: 2px;
        }

        .admin-login-button {
          background: #2f6b4f;

          box-shadow:
            0 8px 22px
            rgba(47, 107, 79, 0.22);

          transition:
            transform 0.24s ease,
            background 0.24s ease,
            box-shadow 0.24s ease;
        }

        .admin-login-button:hover:not(:disabled) {
          transform: translateY(-3px);
          background: #285e45;

          box-shadow:
            0 14px 34px
            rgba(47, 107, 79, 0.3);
        }

        .admin-login-button:active:not(:disabled) {
          transform:
            translateY(0)
            scale(0.985);
        }

        .admin-login-button:disabled {
          animation:
            processingPulse
            1.2s
            ease-in-out
            infinite;
        }

        @media (prefers-reduced-motion: reduce) {
          .login-card,
          .modern-admin-input,
          .admin-login-button,
          .back-button,
          .password-toggle {
            animation: none;
            transition: none;
          }
        }
      `}</style>
    </div>
  );
}