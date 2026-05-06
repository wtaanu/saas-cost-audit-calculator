import React from "react";
import { ArrowRight, ShieldCheck, Calendar } from "lucide-react";

export default function FinalCTA({ onCtaClick }) {
  return (
    <section
      data-testid="final-cta-section"
      className="relative py-24 md:py-32 bg-gradient-to-br from-[#121A38] via-[#0A1128] to-[#121A38] overflow-hidden"
    >
      <div className="absolute inset-0 bg-grid opacity-30 pointer-events-none" />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(600px 300px at 50% 50%, rgba(0,229,255,0.18), transparent 60%)",
        }}
      />

      <div className="relative max-w-4xl mx-auto px-6 md:px-12 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/15 bg-white/5 text-xs text-white/70 mb-6">
          <ShieldCheck className="w-3.5 h-3.5 text-[#CCFF00]" />
          SOC 2-aligned · Your data never leaves the audit
        </div>

        <h2 className="text-4xl md:text-6xl font-extrabold tracking-tight leading-[1.05]" style={{ fontFamily: "Manrope" }}>
          See how much you're <span className="text-[#CCFF00]">overpaying</span>
        </h2>
        <p className="mt-6 text-lg text-white/60 max-w-2xl mx-auto">
          Takes 5 minutes. Works on desktop. Results are instant — no email
          required to see them.
        </p>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            data-testid="final-cta-primary"
            onClick={onCtaClick}
            className="inline-flex items-center gap-2 bg-[#00E5FF] text-[#0A1128] font-bold rounded-lg px-8 py-4 hover:bg-white hover:shadow-[0_0_30px_rgba(0,229,255,0.5)] transition-all"
          >
            Get my SaaS cost audit
            <ArrowRight className="w-4 h-4" />
          </button>
          <a
            data-testid="final-cta-secondary"
            href="mailto:hello@costaudit.example?subject=20-min%20strategy%20call"
            className="inline-flex items-center gap-2 bg-transparent border border-white/20 text-white rounded-lg px-8 py-4 hover:border-white/40 hover:bg-white/5 transition-all"
          >
            <Calendar className="w-4 h-4" />
            Book a 20-min call
          </a>
        </div>

        <p className="mt-6 text-xs text-white/40">
          No credit card. No commitment. Cancel anytime — there's nothing to cancel.
        </p>
      </div>
    </section>
  );
}
