import { useState } from "react";

import {
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

import {
  doc,
  getDoc,
} from "firebase/firestore";

import { useNavigate } from "react-router-dom";

import {
  auth,
  db,
} from "../../firebase/firebase";

export default function LoginForm({ dark = false }) {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const onChange = (event) => {
    const { name, value } = event.target;

    setForm((previousForm) => ({
      ...previousForm,
      [name]: value,
    }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();

    if (!form.email.trim() || !form.password) {
      alert("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      // Sign in through Firebase Authentication
      const userCredential = await signInWithEmailAndPassword(
        auth,
        form.email.trim(),
        form.password
      );

      const firebaseUser = userCredential.user;

      // User document must be:
      // users/{firebaseUser.uid}
      const userReference = doc(
        db,
        "users",
        firebaseUser.uid
      );

      const userSnapshot = await getDoc(userReference);

      // Authentication account exists, but Firestore profile does not exist
      if (!userSnapshot.exists()) {
        await signOut(auth);

        alert(
          "Your user profile was not found. Please contact the administrator."
        );

        return;
      }

      const userData = userSnapshot.data();

      const normalizedStatus = String(
        userData.status || ""
      )
        .trim()
        .toLowerCase();

      /*
        This allows either:
        approved: true

        OR:

        status: "approved"
      */
      const isApproved =
        userData.approved === true ||
        normalizedStatus === "approved";

      if (!isApproved) {
        await signOut(auth);

        alert(
          "Your account is pending admin approval."
        );

        return;
      }

      // Optional role validation
      const normalizedRole = String(
        userData.role || "user"
      )
        .trim()
        .toLowerCase();

      if (
        normalizedRole === "admin" ||
        normalizedRole === "administrator"
      ) {
        await signOut(auth);

        alert(
          "Please use the admin login page for an admin account."
        );

        return;
      }

      // Refresh Firebase token before navigation
      await firebaseUser.getIdToken(true);

      navigate("/user/dashboard", {
        replace: true,
      });
    } catch (error) {
      console.error("User login error:", error);

      if (
        error.code === "auth/invalid-credential" ||
        error.code === "auth/wrong-password" ||
        error.code === "auth/user-not-found"
      ) {
        alert("Email or password is incorrect.");
      } else if (error.code === "auth/too-many-requests") {
        alert(
          "Too many unsuccessful attempts. Please try again later."
        );
      } else if (error.code === "auth/network-request-failed") {
        alert(
          "Network error. Please check your internet connection."
        );
      } else {
        alert(
          error.message ||
            "Unable to login. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const label =
    "text-xs font-semibold uppercase tracking-wide " +
    (dark
      ? "text-[#F4EFE3]/60"
      : "text-gray-700");

  const input =
    "mt-1.5 w-full rounded-xl px-3.5 py-2.5 outline-none transition-all duration-200 " +
    (dark
      ? "bg-black/25 text-[#F4EFE3] placeholder-[#F4EFE3]/30 border border-white/10 focus:border-[#E7A94A]/60 focus:ring-2 focus:ring-[#E7A94A]/20 focus:bg-black/35"
      : "bg-white text-gray-900 border border-gray-300 focus:border-gray-500 focus:ring-2 focus:ring-black/10");

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-5"
    >
      <div className="field-in">
        <h2
          className={
            "font-display text-2xl font-semibold " +
            (dark
              ? "text-[#F4EFE3]"
              : "text-gray-900")
          }
        >
          Login
        </h2>

        <p
          className={
            dark
              ? "mt-1 text-sm text-[#F4EFE3]/55"
              : "mt-1 text-sm text-gray-600"
          }
        >
          Enter your email and password to continue.
        </p>
      </div>

      <div
        className="field-in space-y-4"
        style={{
          animationDelay: "0.05s",
        }}
      >
        {/* EMAIL */}

        <div>
          <label
            htmlFor="login-email"
            className={label}
          >
            Email
          </label>

          <input
            id="login-email"
            className={input}
            type="email"
            name="email"
            value={form.email}
            onChange={onChange}
            placeholder="Enter your email"
            autoComplete="email"
            disabled={loading}
            required
          />
        </div>

        {/* PASSWORD */}

        <div>
          <label
            htmlFor="login-password"
            className={label}
          >
            Password
          </label>

          <div className="relative">
            <input
              id="login-password"
              className={`${input} pr-12`}
              type={
                showPassword
                  ? "text"
                  : "password"
              }
              name="password"
              value={form.password}
              onChange={onChange}
              placeholder="Enter your password"
              autoComplete="current-password"
              disabled={loading}
              required
            />

            <button
              type="button"
              onClick={() =>
                setShowPassword(
                  (previousValue) =>
                    !previousValue
                )
              }
              aria-label={
                showPassword
                  ? "Hide password"
                  : "Show password"
              }
              className={
                "absolute right-3 top-1/2 mt-[3px] -translate-y-1/2 transition-colors " +
                (dark
                  ? "text-[#F4EFE3]/50 hover:text-[#E7A94A]"
                  : "text-gray-500 hover:text-gray-900")
              }
            >
              {showPassword ? (
                <EyeOffIcon />
              ) : (
                <EyeIcon />
              )}
            </button>
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="field-in w-full rounded-xl bg-gradient-to-r from-[#E7A94A] to-[#C98A34] py-3 font-semibold text-[#0D1712] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(231,169,74,0.35)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:shadow-none"
        style={{
          animationDelay: "0.1s",
        }}
      >
        {loading
          ? "Checking Account..."
          : "Login"}
      </button>
    </form>
  );
}

function EyeIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2.5 12C4.5 7.8 7.7 5.7 12 5.7C16.3 5.7 19.5 7.8 21.5 12C19.5 16.2 16.3 18.3 12 18.3C7.7 18.3 4.5 16.2 2.5 12Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <circle
        cx="12"
        cy="12"
        r="2.7"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M3 3L21 21"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      <path
        d="M10.6 6C11.05 5.9 11.52 5.85 12 5.85C16.25 5.85 19.45 7.9 21.5 12C20.78 13.44 19.9 14.65 18.86 15.6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <path
        d="M15.5 17.45C14.45 17.92 13.28 18.15 12 18.15C7.75 18.15 4.55 16.1 2.5 12C3.2 10.6 4.05 9.42 5.05 8.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <path
        d="M9.9 9.9C9.5 10.3 9.3 11 9.3 12C9.3 13.5 10.5 14.7 12 14.7C13 14.7 13.7 14.5 14.1 14.1"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}