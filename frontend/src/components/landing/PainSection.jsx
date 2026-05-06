import React from "react";
import { TrendingDown, AlertTriangle, Layers, ArrowRight } from "lucide-react";

const STATS = [
  {
    value: "55%",
    label: "of SaaS vendors raised rates in 2024",
    icon: TrendingDown,
  },
  {
    value: "106+",
    label: "average apps used by mid-market companies",
    icon: Layers,
  },
  {
    value: "30–40%",
    label: "of SaaS budgets are wasted, not spent",
    icon: AlertTriangle,
  },
];

const LEAKS = [
  { title: "Unused seats", text: "People left. Their licenses didn't." },
  { title: "Tool overlap", text: "Three platforms doing the same job." },
  { title: "Hidden fees", text: "Overage charges. Enterprise-only add-ons." },
  { title: "Abandoned tools", text: "Still billed for tools you stopped using 18 months ago." },
];

export default function PainSection({ onCtaClick }) {
  return (
    <section
      id="why"
      data-testid="pain-section"
      className="relative py-24 md:py-32 bg-[#0A1128]"
    >
      <div className="absolute inset-0 bg-grid opacity-20 pointer-events-none" />
      <div className="relative max-w-7xl mx-auto px-6 md:px-12">
        <div className="max-w-3xl">
          <div className="text-xs font-mono uppercase tracking-[0.3em] text-[#00E5FF] mb-4">
            The problem
          </div>
          <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight" style={{ fontFamily: "Manrope" }}>
            The real cost of your <span className="text-[#CCFF00]">SaaS stack</span>
          </h2>
          <p className="mt-5 text-white/60 text-lg leading-relaxed">
            Your SaaS stack is optimized for features, not cost. You buy tools
            individually. Budgets fragment. Suddenly you're paying for overlapping
            functionality you don't use.
          </p>
        </div>

        {/* Stats row */}
        <div className="grid md:grid-cols-3 gap-4 mt-12">
          {STATS.map((s, i) => (
            <div
              key={s.label}
              data-testid={`pain-stat-${i}`}
              className="bg-[#121A38] border border-white/10 rounded-2xl p-7 hover:border-[#00E5FF]/40 hover:-translate-y-1 transition-all duration-300"
            >
              <s.icon className="w-5 h-5 text-[#00E5FF] mb-4" />
              <div className="text-4xl font-extrabold tracking-tight" style={{ fontFamily: "Manrope" }}>
                {s.value}
              </div>
              <p className="text-sm text-white/60 mt-2 leading-relaxed">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Leak cards */}
        <div className="mt-16">
          <h3 className="text-xl md:text-2xl font-bold mb-6" style={{ fontFamily: "Manrope" }}>
            A typical mid-market company wastes 30–40% on:
          </h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {LEAKS.map((l) => (
              <div
                key={l.title}
                className="bg-[#121A38]/60 border border-white/10 rounded-xl p-5 hover:bg-[#121A38] transition-colors"
                data-testid={`leak-${l.title.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <div className="font-bold text-base mb-2" style={{ fontFamily: "Manrope" }}>
                  {l.title}
                </div>
                <p className="text-sm text-white/60 leading-relaxed">{l.text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12">
          <button
            data-testid="pain-cta-button"
            onClick={onCtaClick}
            className="inline-flex items-center gap-2 bg-[#00E5FF] text-[#0A1128] font-bold rounded-lg px-7 py-4 hover:bg-white hover:shadow-[0_0_24px_rgba(0,229,255,0.4)] transition-all"
          >
            Calculate your waste now
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
