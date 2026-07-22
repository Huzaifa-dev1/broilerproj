import { useState } from "react";
import { createUserWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../../firebase/firebase";

export default function SignupForm({ dark = false }) {
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    role: "Farm Manager",
    farmName: "",
    location: "",
    sheds: "",
    capacity: "",
    password: "",
    confirmPassword: "",
  });

  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();

    if (form.password !== form.confirmPassword) {
      alert("Passwords do not match!");
      return;
    }

    try {
      setLoading(true);

      const userCredential = await createUserWithEmailAndPassword(
        auth,
        form.email,
        form.password
      );

      const user = userCredential.user;

      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        role: form.role,
        farmName: form.farmName,
        location: form.location,
        sheds: form.sheds,
        capacity: form.capacity,
        approved: false,
        status: "pending",
        createdAt: serverTimestamp(),
      });

      await signOut(auth);

      alert("Account created successfully! Please wait for admin approval.");
    } catch (error) {
      console.log(error);
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  const label = "text-sm font-semibold " + (dark ? "text-white/80" : "text-gray-700");
  const input =
    "mt-1 w-full rounded-xl px-3 py-2 outline-none transition " +
    (dark
      ? "bg-white/10 text-white placeholder-white/40 border border-white/10 focus:ring-2 focus:ring-white/20"
      : "bg-white text-gray-900 border focus:ring-2 focus:ring-black/10");

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div>
        <h2 className={"text-2xl font-extrabold " + (dark ? "text-white" : "text-gray-900")}>
          Create Account
        </h2>
        <p className={dark ? "text-sm text-white/60 mt-1" : "text-sm text-gray-600 mt-1"}>
          Register as a farm manager/owner to start monitoring.
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label className={label}>Full Name</label>
          <input className={input} name="fullName" value={form.fullName} onChange={onChange} placeholder="Full Name" required />
        </div>

        <div>
          <label className={label}>Email</label>
          <input className={input} type="email" name="email" value={form.email} onChange={onChange} placeholder="Email" required />
        </div>

        <div>
          <label className={label}>Phone</label>
          <input className={input} name="phone" value={form.phone} onChange={onChange} placeholder="Phone" required />
        </div>

        <div className="lg:col-span-3 sm:col-span-2">
          <label className={label}>Role</label>
          <select className={input} name="role" value={form.role} onChange={onChange}>
            <option>Owner</option>
            <option>Farm Manager</option>
            <option>Organization</option>
          </select>
        </div>
      </div>

      <div className={dark ? "rounded-2xl bg-white/5 border border-white/10 p-4" : "rounded-2xl bg-gray-50 border p-4"}>
        <p className={dark ? "font-semibold text-white" : "font-semibold text-gray-900"}>Farm Details</p>

        <div className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className={label}>Farm Name</label>
            <input className={input} name="farmName" value={form.farmName} onChange={onChange} placeholder="Farm Name" required />
          </div>

          <div className="lg:col-span-2">
            <label className={label}>Location (City/Address)</label>
            <input className={input} name="location" value={form.location} onChange={onChange} placeholder="City / Address" required />
          </div>

          <div>
            <label className={label}>Sheds (optional)</label>
            <input className={input} name="sheds" value={form.sheds} onChange={onChange} placeholder="e.g. 2" />
          </div>

          <div>
            <label className={label}>Capacity (optional)</label>
            <input className={input} name="capacity" value={form.capacity} onChange={onChange} placeholder="e.g. 5000" />
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className={label}>Password</label>
          <input className={input} type="password" name="password" value={form.password} onChange={onChange} placeholder="Password" required />
        </div>

        <div>
          <label className={label}>Confirm Password</label>
          <input className={input} type="password" name="confirmPassword" value={form.confirmPassword} onChange={onChange} placeholder="Confirm Password" required />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 rounded-xl bg-white text-black font-semibold hover:opacity-90 transition disabled:opacity-60"
      >
        {loading ? "Creating Account..." : "Create Account"}
      </button>
    </form>
  );
}