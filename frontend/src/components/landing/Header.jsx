import React, { useState, useEffect } from "react";
import { Wallet } from "lucide-react";

export default function Header({ onCtaClick }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      data-testid="site-header"
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-[#0A1128]/80 backdrop-blur-xl border-b border-white/10"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-6 md:px-12 h-16 flex items-center justify-between">
        <a href="#top" className="flex items-center gap-2" data-testid="brand-logo">
          <span className="w-8 h-8 rounded-lg bg-[#00E5FF] text-[#0A1128] grid place-items-center">
            <Wallet className="w-4 h-4" strokeWidth={2.5} />
          </span>
          <span className="font-bold text-lg tracking-tight" style={{ fontFamily: "Manrope" }}>
            CostAudit
          </span>
        </a>

        <nav className="hidden md:flex items-center gap-8 text-sm text-white/70">
          <a href="#why" className="hover:text-white transition-colors" data-testid="nav-why">
            Why audit
          </a>
          <a href="#process" className="hover:text-white transition-colors" data-testid="nav-process">
            How it works
          </a>
          <a href="#faq" className="hover:text-white transition-colors" data-testid="nav-faq">
            FAQ
          </a>
        </nav>

        <button
          data-testid="header-cta-button"
          onClick={onCtaClick}
          className="bg-[#00E5FF] text-[#0A1128] font-bold rounded-lg px-5 py-2.5 text-sm hover:bg-white hover:shadow-[0_0_20px_rgba(0,229,255,0.4)] transition-all"
        >
          Get My Audit
        </button>
      </div>
    </header>
  );
}
