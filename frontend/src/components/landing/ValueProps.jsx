import React from "react";
import {
  PieChart as PieIcon,
  BarChart3,
  Map,
  Wallet,
  ListChecks,
} from "lucide-react";

const CARDS = [
  {
    title: "Real Spend Breakdown",
    body:
      "Your actual annual SaaS spend vs. how much is paying for unused features and redundant tools. See exactly where the waste is.",
    icon: PieIcon,
    span: "lg:col-span-2",
  },
  {
    title: "Benchmarking",
    body:
      "How your spend compares to similar-sized companies. Are you in line, or wildly overpaying?",
    icon: BarChart3,
  },
  {
    title: "Consolidation Roadmap",
    body:
      "Tools to cut now (quick wins), tools to merge (medium-term), and tools to keep — prioritized by savings potential.",
    icon: Map,
  },
  {
    title: "Savings Estimate",
    body:
      "A specific dollar figure. \"You could save $XXK/year by consolidating Y tools in 90 days.\"",
    icon: Wallet,
  },
  {
    title: "Action Plan",
    body:
      "Three immediate steps you can take this week — before you even start consolidating.",
    icon: ListChecks,
    span: "lg:col-span-2",
  },
];

export default function ValueProps() {
  return (
    <section
      data-testid="value-props-section"
      className="relative py-24 md:py-32 bg-gradient-to-b from-[#0A1128] to-[#08102A]"
    >
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="flex items-end justify-between flex-wrap gap-6 mb-12">
          <div className="max-w-2xl">
            <div className="text-xs font-mono uppercase tracking-[0.3em] text-[#CCFF00] mb-4">
              Your audit includes
            </div>
            <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight" style={{ fontFamily: "Manrope" }}>
              Five things that <span className="text-[#00E5FF]">cut your bill</span>
            </h2>
          </div>
          <p className="text-white/50 max-w-md text-base">
            Not generic advice. Real benchmarks. Specific tools. Numbers your
            CFO can act on.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {CARDS.map((c, i) => (
            <div
              key={c.title}
              data-testid={`value-card-${i}`}
              className={`group relative bg-[#121A38] border border-white/10 rounded-2xl p-7 md:p-8 hover:border-[#00E5FF]/40 hover:-translate-y-1 transition-all duration-300 ${c.span || ""}`}
            >
              <div className="absolute top-6 right-6 text-xs font-mono text-white/30">
                0{i + 1}
              </div>
              <div className="w-11 h-11 rounded-xl bg-[#1A2548] grid place-items-center mb-5 group-hover:bg-[#00E5FF]/15 transition-colors">
                <c.icon className="w-5 h-5 text-[#00E5FF]" />
              </div>
              <h3 className="text-xl font-bold mb-3" style={{ fontFamily: "Manrope" }}>
                {c.title}
              </h3>
              <p className="text-white/60 leading-relaxed text-sm">{c.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
