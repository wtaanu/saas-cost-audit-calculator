import React from "react";
import { ListPlus, Cpu, Download } from "lucide-react";

const STEPS = [
  {
    num: "01",
    title: "Input your stack",
    body: "List the tools you use and approximate annual spend. Takes 3 minutes.",
    icon: ListPlus,
  },
  {
    num: "02",
    title: "Get your audit",
    body:
      "Our algorithm compares your stack to 10,000+ benchmarks and identifies overlap, waste and opportunities.",
    icon: Cpu,
  },
  {
    num: "03",
    title: "Download your roadmap",
    body:
      "A custom 90-day consolidation plan with specific tool recommendations and savings estimates.",
    icon: Download,
  },
];

export default function HowItWorks() {
  return (
    <section
      id="process"
      data-testid="how-it-works-section"
      className="relative py-24 md:py-32 bg-[#08102A]"
    >
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <div className="text-xs font-mono uppercase tracking-[0.3em] text-[#00E5FF] mb-4">
            How it works
          </div>
          <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight" style={{ fontFamily: "Manrope" }}>
            Three steps. Five minutes. Zero friction.
          </h2>
        </div>

        <div className="relative grid md:grid-cols-3 gap-8">
          {/* Connecting line on md+ */}
          <div className="hidden md:block absolute top-12 left-[16%] right-[16%] h-px bg-gradient-to-r from-transparent via-[#00E5FF]/30 to-transparent pointer-events-none" />

          {STEPS.map((s, i) => (
            <div
              key={s.num}
              data-testid={`step-${s.num}`}
              className="relative bg-[#121A38] border border-white/10 rounded-2xl p-8 hover:border-[#00E5FF]/40 hover:-translate-y-1 transition-all duration-300"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="w-12 h-12 rounded-xl bg-[#00E5FF]/10 grid place-items-center">
                  <s.icon className="w-5 h-5 text-[#00E5FF]" />
                </div>
                <div className="text-3xl font-extrabold text-white/10 tabular-nums" style={{ fontFamily: "Manrope" }}>
                  {s.num}
                </div>
              </div>
              <h3 className="text-xl font-bold mb-3" style={{ fontFamily: "Manrope" }}>
                {s.title}
              </h3>
              <p className="text-white/60 leading-relaxed text-sm">{s.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
