import { NavLink } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="bg-[#0b0f14] border-t border-white/10">
      <div className="max-w-7xl mx-auto px-6 py-12 grid gap-10 md:grid-cols-4 text-white">

        {/* Brand */}
        <div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-black/70 text-white grid place-items-center font-extrabold">
              PF
            </div>
            <div>
              <p className="font-bold">PoultryFarm AI</p>
              <p className="text-xs text-white/60">Smart Farm Management</p>
            </div>
          </div>

          <p className="mt-4 text-sm text-white/70 leading-relaxed">
            PoultryFarm AI helps farm owners and managers monitor poultry farms
            using AI-powered chick counting, IoT temperature tracking, and smart
            reporting — all in one platform.
          </p>
        </div>

        {/* Quick Links */}
        <div>
          <h4 className="font-semibold mb-3">Quick Links</h4>
          <ul className="space-y-2 text-sm text-white/70">
            <li>
              <NavLink to="/" className="hover:text-white transition">
                Home
              </NavLink>
            </li>
            <li>
              <NavLink to="/chick-count" className="hover:text-white transition">
                AI Chick Count
              </NavLink>
            </li>
            <li>
              <NavLink to="/auth" className="hover:text-white transition">
                Login / Sign Up
              </NavLink>
            </li>
          </ul>
        </div>

        {/* Features */}
        <div>
          <h4 className="font-semibold mb-3">Features</h4>
          <ul className="space-y-2 text-sm text-white/70">
            <li>24/7 Farm Monitoring</li>
            <li>AI Chick Counting</li>
            <li>IoT Temperature Tracking</li>
            <li>Inventory & Smart Reports</li>
          </ul>
        </div>

        {/* Contact */}
        <div>
          <h4 className="font-semibold mb-3">Contact Us</h4>
          <ul className="space-y-3 text-sm text-white/70">
            <li>
              📍 <span className="ml-1">Lahore, Pakistan</span>
            </li>
            <li>
              📞 <span className="ml-1">+92 3XX XXX XXXX</span>
            </li>
            <li>
              ✉️ <span className="ml-1">support@poultryfarmai.com</span>
            </li>
            <li>
              🕒 <span className="ml-1">Mon – Sat, 9:00 AM – 6:00 PM</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex flex-col md:flex-row items-center justify-between text-xs text-white/50">
          <p>© {new Date().getFullYear()} PoultryFarm AI. All rights reserved.</p>
          <p className="mt-2 md:mt-0">
            Final Year Project — AI Integrated Poultry Farm Management System
          </p>
        </div>
      </div>
    </footer>
  );
}
