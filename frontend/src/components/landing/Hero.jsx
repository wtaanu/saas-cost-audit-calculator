import React, { forwardRef, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { ArrowRight, Lock, Clock, BadgeCheck } from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const COMPANY_SIZES = [
  { value: "10-50", label: "10–50 employees" },
  { value: "50-100", label: "50–100 employees" },
  { value: "100-250", label: "100–250 employees" },
  { value: "250-500", label: "250–500 employees" },
  { value: "500+", label: "500+ employees" },
];

const Hero = forwardRef(function Hero({ onAuditComplete }, ref) {
  const [form, setForm] = useState({
    company_name: "",
    num_saas_tools: "",
    annual_saas_spend: "",
    num_employees: "",
    feature_usage_pct: 40,
    email: "",
    company_size: "100-250",
  });
  const [loading, setLoading] = useState(false);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.company_name.trim()) return toast.error("Please enter your company name.");
    const tools = parseInt(form.num_saas_tools, 10);
    const spend = parseFloat(form.annual_saas_spend);
    const emp = parseInt(form.num_employees, 10);
    if (!tools || tools < 1) return toast.error("Enter the number of SaaS tools you use.");
    if (!spend || spend < 1000) return toast.error("Enter a realistic annual SaaS spend (e.g., 50000).");
    if (!emp || emp < 1) return toast.error("Enter the number of employees.");
    if (!form.email || !form.email.includes("@")) return toast.error("Enter a valid email to get results.");

    setLoading(true);
    try {
      const { data } = await axios.post(`${API}/submissions`, {
        company_name: form.company_name.trim(),
        num_saas_tools: tools,
        annual_saas_spend: spend,
        num_employees: emp,
        feature_usage_pct: form.feature_usage_pct,
        email: form.email.trim(),
        company_size: form.company_size,
      });
      if (data?.email_status?.sent) {
        toast.success("Audit ready — also sent to your inbox.");
      } else {
        toast.success("Audit ready — scroll to see your results.");
      }
      onAuditComplete(data);
    } catch (err) {
      console.error(err);
      const msg = err?.response?.data?.detail || "Could not run audit. Please try again.";
      toast.error(typeof msg === "string" ? msg : "Could not run audit. Please try again.");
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
            Free tool · Instant results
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
            tools are quietly draining your budget. Used by 2,000+ finance teams.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-white/60">
            <span className="inline-flex items-center gap-2"><Clock className="w-4 h-4 text-[#00E5FF]" /> 5-minute audit</span>
            <span className="inline-flex items-center gap-2"><Lock className="w-4 h-4 text-[#00E5FF]" /> Private &amp; secure</span>
            <span className="inline-flex items-center gap-2"><BadgeCheck className="w-4 h-4 text-[#00E5FF]" /> Detailed report emailed</span>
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
            <div className="mb-6">
              <div className="text-xs font-mono uppercase tracking-widest text-[#00E5FF]">
                Cost Audit
              </div>
              <h3 className="text-xl font-bold mt-1" style={{ fontFamily: "Manrope" }}>
                Get your SaaS audit
              </h3>
            </div>

            <form onSubmit={submit} className="space-y-4">
              {/* Company name */}
              <Field label="Company name">
                <input
                  data-testid="input-company-name"
                  type="text"
                  value={form.company_name}
                  onChange={(e) => set("company_name", e.target.value)}
                  placeholder="Acme Inc."
                  className="w-full bg-[#1A2548] border border-white/10 rounded-lg px-3 py-3 text-white placeholder-white/30 focus:border-[#00E5FF] focus:ring-1 focus:ring-[#00E5FF] focus:outline-none transition-all text-sm"
                />
              </Field>

              {/* Tools + Employees */}
              <div className="grid grid-cols-2 gap-3">
                <Field label="SaaS tools">
                  <input
                    data-testid="input-num-tools"
                    type="number"
                    min="1"
                    value={form.num_saas_tools}
                    onChange={(e) => set("num_saas_tools", e.target.value)}
                    placeholder="25"
                    className="w-full bg-[#1A2548] border border-white/10 rounded-lg px-3 py-3 text-white placeholder-white/30 focus:border-[#00E5FF] focus:ring-1 focus:ring-[#00E5FF] focus:outline-none transition-all text-sm"
                  />
                </Field>
                <Field label="Employees">
                  <input
                    data-testid="input-employees"
                    type="number"
                    min="1"
                    value={form.num_employees}
                    onChange={(e) => set("num_employees", e.target.value)}
                    placeholder="120"
                    className="w-full bg-[#1A2548] border border-white/10 rounded-lg px-3 py-3 text-white placeholder-white/30 focus:border-[#00E5FF] focus:ring-1 focus:ring-[#00E5FF] focus:outline-none transition-all text-sm"
                  />
                </Field>
              </div>

              {/* Spend */}
              <Field label="Annual SaaS spend">
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40">$</span>
                  <input
                    data-testid="input-annual-spend"
                    type="number"
                    min="0"
                    step="1000"
                    value={form.annual_saas_spend}
                    onChange={(e) => set("annual_saas_spend", e.target.value)}
                    placeholder="250000"
                    className="w-full bg-[#1A2548] border border-white/10 rounded-lg pl-7 pr-3 py-3 text-white placeholder-white/30 focus:border-[#00E5FF] focus:ring-1 focus:ring-[#00E5FF] focus:outline-none transition-all text-sm"
                  />
                </div>
              </Field>

              {/* Company size */}
              <Field label="Company size (for benchmarking)">
                <select
                  data-testid="input-company-size"
                  value={form.company_size}
                  onChange={(e) => set("company_size", e.target.value)}
                  className="w-full bg-[#1A2548] border border-white/10 rounded-lg px-3 py-3 text-white focus:border-[#00E5FF] focus:ring-1 focus:ring-[#00E5FF] focus:outline-none transition-all text-sm"
                >
                  {COMPANY_SIZES.map((s) => (
                    <option key={s.value} value={s.value} className="bg-[#0A1128]">
                      {s.label}
                    </option>
                  ))}
                </select>
              </Field>

              {/* Usage slider */}
              <div>
                <div className="flex justify-between mb-2">
                  <label className="text-xs text-white/70">Average feature usage</label>
                  <span className="text-xs font-semibold text-[#00E5FF] tabular-nums" data-testid="usage-pct-display">
                    {form.feature_usage_pct}%
                  </span>
                </div>
                <input
                  data-testid="input-usage-slider"
                  type="range"
                  min="0"
                  max="100"
                  value={form.feature_usage_pct}
                  onChange={(e) => set("feature_usage_pct", parseInt(e.target.value, 10))}
                  className="w-full h-2 rounded-lg appearance-none cursor-pointer bg-[#1A2548] accent-[#00E5FF]"
                />
                <div className="flex justify-between text-[10px] text-white/40 mt-1">
                  <span>Barely used</span>
                  <span>Fully utilised</span>
                </div>
              </div>

              {/* Email */}
              <Field label="Work email (we'll email your report)">
                <input
                  data-testid="input-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                  placeholder="you@company.com"
                  className="w-full bg-[#1A2548] border border-white/10 rounded-lg px-3 py-3 text-white placeholder-white/30 focus:border-[#00E5FF] focus:ring-1 focus:ring-[#00E5FF] focus:outline-none transition-all text-sm"
                />
              </Field>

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

function Field({ label, children }) {
  return (
    <div>
      <label className="text-xs text-white/70 mb-1.5 block">{label}</label>
      {children}
    </div>
  );
}

export default Hero;
