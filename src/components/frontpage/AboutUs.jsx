import React, { useState } from "react";
import { Sprout, MapPinned, MessageSquareText, PhoneCall, Send } from "lucide-react";

export default function AboutUs() {
  const [complaint, setComplaint] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    alert("✅ Complaint submitted successfully. Our team will contact you soon.");
    setComplaint("");
  };

  return (
    <div className="relative min-h-screen pt-28 pb-20 text-[#F4EFE3] overflow-hidden font-sans">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap');
        .font-display { font-family: 'Fraunces', serif; }
        .font-sans { font-family: 'Inter', sans-serif; }

        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .reveal { animation: fadeUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) both; }

        @keyframes riseGlow {
          0%   { transform: translate(-50%, 6%) scale(0.94); opacity: 0.5; }
          100% { transform: translate(-50%, 0%) scale(1); opacity: 0.85; }
        }
        .rise-glow { animation: riseGlow 2.2s ease-out forwards; }

        @media (prefers-reduced-motion: reduce) {
          .reveal, .rise-glow { animation: none !important; }
        }
      `}</style>

      {/* Background */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-[#080C09] via-[#0D1712] to-[#050706]" />
      <div
        className="rise-glow pointer-events-none absolute -z-10 left-1/2 top-[-14%] w-[1000px] h-[520px] rounded-full blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(231,169,74,0.16) 0%, rgba(143,174,123,0.08) 45%, transparent 70%)",
        }}
      />
      <div className="pointer-events-none absolute -z-10 left-0 right-0 top-[30%] h-px bg-gradient-to-r from-transparent via-[#E7A94A]/20 to-transparent" />

      <div className="max-w-5xl mx-auto px-6">

        {/* Heading */}
        <div className="reveal text-center mb-4">
          <p className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E7A94A]/10 border border-[#E7A94A]/25 text-xs tracking-wide uppercase text-[#E7A94A]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#E7A94A]" />
            About Us
          </p>
        </div>

        <h1 className="reveal font-display text-4xl md:text-5xl font-semibold mb-6 text-center tracking-tight">
          About <span className="text-[#E7A94A]">PoultryFarm AI</span>
        </h1>

        <p className="reveal text-center text-[#F4EFE3]/65 max-w-3xl mx-auto mb-14 leading-relaxed" style={{ animationDelay: "0.05s" }}>
          PoultryFarm AI is a smart poultry farm management system that integrates
          Artificial Intelligence and IoT technologies to modernize poultry farming
          operations in Pakistan.
        </p>

        {/* Vision */}
        <div
          className="reveal group relative bg-white/[0.04] border border-white/10 rounded-2xl p-7 mb-6 transition-all duration-300 hover:bg-white/[0.06] hover:border-[#8FAE7B]/40 hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(0,0,0,0.4)]"
          style={{ animationDelay: "0.1s" }}
        >
          <div className="absolute top-0 left-7 right-7 h-px bg-gradient-to-r from-transparent via-[#8FAE7B]/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <div className="flex items-center gap-4 mb-3">
            <span className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#8FAE7B]/12 border border-[#8FAE7B]/25 text-[#8FAE7B] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
              <Sprout size={22} strokeWidth={2} />
            </span>
            <h2 className="font-display text-2xl font-semibold">Our Vision</h2>
          </div>
          <p className="text-[#F4EFE3]/65 leading-relaxed">
            Our vision is to empower poultry farmers with intelligent tools that
            improve productivity, reduce losses, and ensure data-driven decision-making.
            We aim to transform traditional poultry farming into a smart, efficient,
            and sustainable industry using AI-powered automation.
          </p>
        </div>

        {/* Pakistan Industry Help */}
        <div
          className="reveal group relative bg-white/[0.04] border border-white/10 rounded-2xl p-7 mb-8 transition-all duration-300 hover:bg-white/[0.06] hover:border-[#E7A94A]/40 hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(0,0,0,0.4)]"
          style={{ animationDelay: "0.15s" }}
        >
          <div className="absolute top-0 left-7 right-7 h-px bg-gradient-to-r from-transparent via-[#E7A94A]/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
          <div className="flex items-center gap-4 mb-4">
            <span className="flex items-center justify-center w-11 h-11 rounded-xl bg-[#E7A94A]/12 border border-[#E7A94A]/25 text-[#E7A94A] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
              <MapPinned size={22} strokeWidth={2} />
            </span>
            <h2 className="font-display text-2xl font-semibold">
              How This Project Helps Pakistan's Poultry Industry
            </h2>
          </div>
          <ul className="space-y-3">
            {[
              "AI-based chick counting reduces manual labor and human errors",
              "IoT temperature monitoring prevents heat stress and chick mortality",
              "Real-time farm analytics improve decision-making",
              "Cost reduction through automation and early issue detection",
              "Supports small and large-scale poultry farms across Pakistan",
            ].map((item, i) => (
              <li key={i} className="flex items-start gap-3 text-[#F4EFE3]/70">
                <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#E7A94A] shrink-0" />
                <span className="leading-relaxed">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Complaint Box */}
        <div
          className="reveal relative bg-white/[0.04] border border-white/10 rounded-2xl p-7 mb-8 transition-all duration-300 hover:border-white/20"
          style={{ animationDelay: "0.2s" }}
        >
          <div className="flex items-center gap-4 mb-5">
            <span className="flex items-center justify-center w-11 h-11 rounded-xl bg-white/[0.06] border border-white/15 text-[#F4EFE3]">
              <MessageSquareText size={22} strokeWidth={2} />
            </span>
            <div>
              <h2 className="font-display text-2xl font-semibold">Submit a Complaint</h2>
              <p className="text-sm text-[#F4EFE3]/50 mt-0.5">We usually respond within 24 hours.</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="relative">
              <textarea
                value={complaint}
                onChange={(e) => setComplaint(e.target.value)}
                required
                placeholder="Write your complaint here..."
                maxLength={500}
                className="w-full h-36 p-4 rounded-xl bg-black/25 border border-white/10 text-[#F4EFE3] placeholder-[#F4EFE3]/30 outline-none transition-all duration-200 focus:border-[#E7A94A]/60 focus:ring-2 focus:ring-[#E7A94A]/20 focus:bg-black/35 resize-none"
              />
              <span className="absolute bottom-3 right-4 text-xs text-[#F4EFE3]/30">
                {complaint.length}/500
              </span>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-[#0D1712] bg-gradient-to-r from-[#E7A94A] to-[#C98A34] hover:shadow-[0_8px_24px_rgba(231,169,74,0.35)] hover:-translate-y-0.5 transition-all duration-200"
            >
              <Send size={17} strokeWidth={2.2} />
              Submit Complaint
            </button>
          </form>
        </div>

        {/* Contact */}
        <div
          className="reveal relative bg-white/[0.04] border border-white/10 rounded-2xl p-8 text-center transition-all duration-300 hover:bg-white/[0.06] hover:border-[#8FAE7B]/40"
          style={{ animationDelay: "0.25s" }}
        >
          <span className="mx-auto mb-4 flex items-center justify-center w-12 h-12 rounded-xl bg-[#8FAE7B]/12 border border-[#8FAE7B]/25 text-[#8FAE7B]">
            <PhoneCall size={22} strokeWidth={2} />
          </span>
          <h2 className="font-display text-2xl font-semibold mb-2">Contact Us</h2>
          <p className="text-[#F4EFE3]/65 mb-6">
            Need fast support? Contact us directly on WhatsApp.
          </p>

          <a
            href="https://wa.me/923001234567"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#25D366] to-[#1DA851] text-[#052013] font-bold hover:shadow-[0_8px_24px_rgba(37,211,102,0.35)] hover:-translate-y-0.5 transition-all duration-200"
          >
            Chat on WhatsApp
          </a>
        </div>

      </div>
    </div>
  );
}