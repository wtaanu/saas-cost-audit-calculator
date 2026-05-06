import React, { useState, useMemo } from "react";
import axios from "axios";
import { toast } from "sonner";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { Mail, CheckCircle2, TrendingUp, Target, Sparkles } from "lucide-react";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const COLORS = ["#00E5FF", "#CCFF00", "#FFB800", "#FF6B9D"];

function fmtMoney(n) {
  if (n >= 1000000) return `$${(n / 1000000).toFixed(2)}M`;
  if (n >= 1000) return `$${(n / 1000).toFixed(1)}K`;
  return `$${Math.round(n).toLocaleString()}`;
}

export default function ResultsPanel({ result }) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const chartData = useMemo(
    () =>
      result.breakdown.map((b) => ({
        name: b.category,
        value: b.amount,
        description: b.description,
      })),
    [result]
  );

  const submitLead = async (e) => {
    e.preventDefault();
    if (!email || !email.includes("@")) {
      toast.error("Please enter a valid email.");
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await axios.post(`${API}/audit/lead`, {
        audit_id: result.id,
        email,
        company: company || null,
      });
      setSubmitted(true);
      if (data?.email_status?.sent) {
        toast.success("Audit sent to your inbox.");
      } else {
        toast.success("Audit saved. Detailed report will be emailed to you shortly.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Could not save your details. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      data-testid="results-panel"
      className="relative bg-[#0A1128] border-y border-white/10 py-16 md:py-24"
    >
      <div className="absolute inset-0 bg-grid opacity-20 pointer-events-none" />
      <div className="relative max-w-7xl mx-auto px-6 md:px-12">
        {/* Headline number */}
        <div className="text-center mb-12">
          <div className="text-xs font-mono uppercase tracking-[0.3em] text-[#CCFF00] mb-3">
            Your audit · Live result
          </div>
          <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight" style={{ fontFamily: "Manrope" }}>
            You're overpaying by{" "}
            <span className="text-[#CCFF00] tabular-nums" data-testid="results-waste-amount">
              {fmtMoney(result.wasted_spend_usd)}
            </span>{" "}
            a year
          </h2>
          <p className="mt-4 text-white/60 max-w-2xl mx-auto">
            That's <span className="text-white font-semibold">{result.waste_pct}%</span> of your{" "}
            <span className="tabular-nums">{fmtMoney(result.annual_spend_usd)}</span> annual SaaS budget.
            Here's where it's leaking.
          </p>
        </div>

        <div className="grid lg:grid-cols-5 gap-8">
          {/* Chart + breakdown */}
          <div className="lg:col-span-3 bg-[#121A38] border border-white/10 rounded-2xl p-6 md:p-8">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-lg" style={{ fontFamily: "Manrope" }}>
                Where your spend is leaking
              </h3>
              <span className="text-xs px-2 py-1 rounded-md bg-[#00E5FF]/10 text-[#00E5FF] font-mono">
                {result.estimated_tools} tools
              </span>
            </div>

            <div className="grid md:grid-cols-2 gap-6 items-center">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartData}
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={3}
                      dataKey="value"
                      stroke="#0A1128"
                      strokeWidth={2}
                    >
                      {chartData.map((entry, idx) => (
                        <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(v) => fmtMoney(v)}
                      contentStyle={{
                        background: "#0A1128",
                        border: "1px solid rgba(255,255,255,0.15)",
                        borderRadius: 8,
                        color: "#fff",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <ul className="space-y-3" data-testid="results-breakdown-list">
                {result.breakdown.map((b, i) => (
                  <li
                    key={b.category}
                    className="flex items-start gap-3 p-3 rounded-lg bg-[#1A2548]/60 border border-white/5"
                  >
                    <span
                      className="w-3 h-3 rounded-full mt-1.5 shrink-0"
                      style={{ background: COLORS[i % COLORS.length] }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center gap-2">
                        <span className="font-semibold text-sm">{b.category}</span>
                        <span className="font-bold tabular-nums text-sm">
                          {fmtMoney(b.amount)}
                        </span>
                      </div>
                      <p className="text-xs text-white/50 mt-0.5 leading-relaxed">
                        {b.description}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Side metrics + lead form */}
          <div className="lg:col-span-2 space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <Stat
                icon={<TrendingUp className="w-4 h-4" />}
                label="Realistic year-1 savings"
                value={fmtMoney(result.headline_savings_year)}
                accent="#CCFF00"
                testid="stat-savings"
              />
              <Stat
                icon={<Target className="w-4 h-4" />}
                label="Tools to consolidate"
                value={`${result.consolidation_targets}`}
                accent="#00E5FF"
                testid="stat-consolidate"
              />
              <Stat
                icon={<Sparkles className="w-4 h-4" />}
                label="Your $/employee"
                value={fmtMoney(result.your_spend_per_employee)}
                accent="#FFB800"
                testid="stat-per-employee"
              />
              <Stat
                icon={<CheckCircle2 className="w-4 h-4" />}
                label="Benchmark $/emp"
                value={fmtMoney(result.benchmark_spend_per_employee)}
                accent="#00E5FF"
                testid="stat-benchmark"
              />
            </div>

            {/* Lead form */}
            <div className="bg-[#121A38] border border-white/10 rounded-2xl p-6">
              {!submitted ? (
                <>
                  <div className="flex items-center gap-2 mb-3">
                    <Mail className="w-4 h-4 text-[#00E5FF]" />
                    <h4 className="font-bold" style={{ fontFamily: "Manrope" }}>
                      Get the full 90-day roadmap
                    </h4>
                  </div>
                  <p className="text-xs text-white/50 mb-4 leading-relaxed">
                    We'll email a detailed audit with quick wins, consolidation
                    targets, and benchmarks. No spam.
                  </p>
                  <form onSubmit={submitLead} className="space-y-3">
                    <input
                      data-testid="lead-email-input"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full bg-[#1A2548] border border-white/10 rounded-lg px-3 py-3 text-white placeholder-white/30 focus:border-[#00E5FF] focus:ring-1 focus:ring-[#00E5FF] focus:outline-none transition-all text-sm"
                    />
                    <input
                      data-testid="lead-company-input"
                      type="text"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder="Company (optional, helps benchmarking)"
                      className="w-full bg-[#1A2548] border border-white/10 rounded-lg px-3 py-3 text-white placeholder-white/30 focus:border-[#00E5FF] focus:ring-1 focus:ring-[#00E5FF] focus:outline-none transition-all text-sm"
                    />
                    <button
                      data-testid="lead-submit-button"
                      type="submit"
                      disabled={submitting}
                      className="w-full bg-[#CCFF00] text-[#0A1128] font-bold rounded-lg py-3 hover:bg-white hover:shadow-[0_0_24px_rgba(204,255,0,0.4)] transition-all disabled:opacity-60"
                    >
                      {submitting ? "Sending…" : "Email me the full roadmap"}
                    </button>
                  </form>
                </>
              ) : (
                <div className="text-center py-6" data-testid="lead-success">
                  <div className="w-12 h-12 rounded-full bg-[#CCFF00]/15 grid place-items-center mx-auto mb-3">
                    <CheckCircle2 className="w-6 h-6 text-[#CCFF00]" />
                  </div>
                  <h4 className="font-bold mb-1" style={{ fontFamily: "Manrope" }}>
                    You're all set
                  </h4>
                  <p className="text-sm text-white/60">
                    Your detailed audit is on its way to <span className="text-white">{email}</span>.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick wins */}
        <div className="mt-10 bg-gradient-to-br from-[#121A38] to-[#1A2548] border border-white/10 rounded-2xl p-6 md:p-8">
          <h3 className="font-bold text-lg mb-4" style={{ fontFamily: "Manrope" }}>
            3 quick wins for this week
          </h3>
          <div className="grid md:grid-cols-3 gap-4">
            {result.quick_wins.map((w, i) => (
              <div
                key={i}
                data-testid={`quick-win-${i}`}
                className="bg-[#0A1128]/60 border border-white/5 rounded-xl p-4"
              >
                <div className="text-xs font-mono text-[#00E5FF] mb-2">
                  STEP {String(i + 1).padStart(2, "0")}
                </div>
                <p className="text-sm text-white/80 leading-relaxed">{w}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Stat({ icon, label, value, accent, testid }) {
  return (
    <div
      data-testid={testid}
      className="bg-[#121A38] border border-white/10 rounded-xl p-4"
    >
      <div className="flex items-center gap-2 text-xs text-white/50 mb-2">
        <span style={{ color: accent }}>{icon}</span>
        {label}
      </div>
      <div className="text-xl font-extrabold tabular-nums" style={{ color: accent }}>
        {value}
      </div>
    </div>
  );
}
