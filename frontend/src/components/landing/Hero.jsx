import React, { forwardRef, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { ArrowRight, Lock, Clock, BadgeCheck } from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const TOOL_RANGES = [
  { value: "5-15", label: "5–15 tools" },
  { value: "16-30", label: "16–30 tools" },
  { value: "30-50", label: "30–50 tools" },
  { value: "50+", label: "50+ tools" },
];

const Hero = forwardRef(function Hero({ onAuditComplete }, ref) {
  const [toolsRange, setToolsRange] = useState("16-30");
  const [annualSpend, setAnnualSpend] = useState("250000");
  const [employees, setEmployees] = useState("120");
  const [usagePct, setUsagePct] = useState(55);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const spend = parseFloat(annualSpend);
    const emp = parseInt(employees, 10);
    if (!spend || spend < 1000) {
      toast.error("Enter a realistic annual spend (e.g., 50000).");
      return;
    }
    if (!emp || emp < 1) {
      toast.error("Enter the number of employees.");
      return;
    }
    setLoading(true);
    try {
      const { data } = await axios.post(`${API}/audit/calculate`, {
        tools_range: toolsRange,
        annual_spend_usd: spend,
        employees: emp,
        feature_usage_pct: usagePct,
      });
      toast.success("Audit ready — scroll to see your results.");
      onAuditComplete(data);
    } catch (err) {
      console.error(err);
      toast.error("Could not calculate audit. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      ref={ref}
      id="top"
      data-testid="hero-section"
      className="relative pt-28 md:pt-32 pb-20 md:pb-28 overflow-hidden"
    >
      <div className="hero-halo" />
      <div className="absolute inset-0 bg-grid opacity-30 pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-6 md:px-12 grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
        {/* LEFT — copy */}
        <div className="reveal">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-white/15 bg-white/5 text-xs text-white/70 mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-[#CCFF00]" />
            Free tool · No sign-up required
          </div>
          <h1
            className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-[1.05] tracking-tight"
            data-testid="hero-headline"
          >
            Find Hidden{" "}
            <span className="text-[#00E5FF]">SaaS Costs</span> in 5 Minutes
          </h1>
          <p className="mt-6 text-base md:text-lg text-white/70 max-w-xl leading-relaxed">
            Discover how much you're overpaying for your SaaS stack — and which
            tools are quietly draining your budget. Used by 2,000+ finance
            teams.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-white/60">
            <span className="inline-flex items-center gap-2"><Clock className="w-4 h-4 text-[#00E5FF]" /> 5-minute audit</span>
            <span className="inline-flex items-center gap-2"><Lock className="w-4 h-4 text-[#00E5FF]" /> No credit card</span>
            <span className="inline-flex items-center gap-2"><BadgeCheck className="w-4 h-4 text-[#00E5FF]" /> Private &amp; instant</span>
          </div>

          <div className="mt-10 flex items-center gap-4">
            <div className="flex -space-x-2">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="w-8 h-8 rounded-full border-2 border-[#0A1128] bg-gradient-to-br from-[#1A2548] to-[#2A3568]"
                />
              ))}
            </div>
            <div className="text-sm">
              <div className="text-white font-semibold">$82K saved on average</div>
              <div className="text-white/50 text-xs">across 2,000+ audits run</div>
            </div>
          </div>
        </div>

        {/* RIGHT — calculator */}
        <div
          className="relative reveal"
          style={{ animationDelay: "0.15s" }}
          data-testid="hero-calculator-card"
        >
          <div className="absolute -inset-2 bg-gradient-to-br from-[#00E5FF]/20 to-[#CCFF00]/10 blur-2xl rounded-3xl" />
          <div className="relative bg-[#121A38] border border-white/10 rounded-2xl shadow-2xl shadow-black/50 p-6 md:p-8">
            <div className="flex items-center justify-between mb-6">
              <div>
                <div className="text-xs font-mono uppercase tracking-widest text-[#00E5FF]">
                  Cost Audit
                </div>
                <h3 className="text-xl font-bold mt-1" style={{ fontFamily: "Manrope" }}>
                  Your estimated wasted spend
                </h3>
              </div>
              <div className="text-2xl font-extrabold tabular-nums text-[#CCFF00]">
                $—
              </div>
            </div>

            <form onSubmit={submit} className="space-y-5">
              {/* Tools range */}
              <div>
                <label className="text-sm text-white/70 mb-2 block">
                  Number of SaaS tools you use
                </label>
                <div className="grid grid-cols-4 gap-2" data-testid="tools-range-group">
                  {TOOL_RANGES.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      data-testid={`tools-range-${opt.value}`}
                      onClick={() => setToolsRange(opt.value)}
                      className={`py-2.5 rounded-lg text-xs font-semibold transition-all ${
                        toolsRange === opt.value
                          ? "bg-[#00E5FF] text-[#0A1128]"
                          : "bg-[#1A2548] text-white/70 hover:bg-[#243168] border border-white/5"
                      }`}
                    >
                      {opt.label.split(" ")[0]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Spend + Employees */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm text-white/70 mb-2 block">
                    Annual SaaS spend
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40">$</span>
                    <input
                      data-testid="input-annual-spend"
                      type="number"
                      min="0"
                      step="1000"
                      value={annualSpend}
                      onChange={(e) => setAnnualSpend(e.target.value)}
                      placeholder="250000"
                      className="w-full bg-[#1A2548] border border-white/10 rounded-lg pl-7 pr-3 py-3 text-white placeholder-white/30 focus:border-[#00E5FF] focus:ring-1 focus:ring-[#00E5FF] focus:outline-none transition-all"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm text-white/70 mb-2 block">
                    Employees
                  </label>
                  <input
                    data-testid="input-employees"
                    type="number"
                    min="1"
                    value={employees}
                    onChange={(e) => setEmployees(e.target.value)}
                    placeholder="120"
                    className="w-full bg-[#1A2548] border border-white/10 rounded-lg px-3 py-3 text-white placeholder-white/30 focus:border-[#00E5FF] focus:ring-1 focus:ring-[#00E5FF] focus:outline-none transition-all"
                  />
                </div>
              </div>

              {/* Usage slider */}
              <div>
                <div className="flex justify-between mb-2">
                  <label className="text-sm text-white/70">Average feature usage</label>
                  <span className="text-sm font-semibold text-[#00E5FF] tabular-nums" data-testid="usage-pct-display">
                    {usagePct}%
                  </span>
                </div>
                <input
                  data-testid="input-usage-slider"
                  type="range"
                  min="0"
                  max="100"
                  value={usagePct}
                  onChange={(e) => setUsagePct(parseInt(e.target.value, 10))}
                  className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-[#1A2548] accent-[#00E5FF]"
                />
                <div className="flex justify-between text-[10px] text-white/40 mt-1">
                  <span>Barely used</span>
                  <span>Fully utilised</span>
                </div>
              </div>

              <button
                data-testid="hero-submit-button"
                disabled={loading}
                type="submit"
                className="w-full bg-[#00E5FF] text-[#0A1128] font-bold rounded-lg py-4 hover:bg-white hover:shadow-[0_0_30px_rgba(0,229,255,0.5)] transition-all disabled:opacity-60 inline-flex items-center justify-center gap-2"
              >
                {loading ? "Auditing your stack…" : "Get My Audit"}
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>

              <p className="text-xs text-white/40 text-center">
                Takes 5 minutes. No credit card. No commitment.
              </p>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
});

export default Hero;
