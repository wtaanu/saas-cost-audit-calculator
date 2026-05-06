import React, { useMemo } from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  TrendingUp,
  Target,
  Mail,
  CheckCircle2,
  Users,
  Scale,
  ArrowDownRight,
  ArrowUpRight,
} from "lucide-react";

const COLORS = ["#00E5FF", "#CCFF00", "#FFB800", "#FF6B9D"];

function fmtMoney(n) {
  const v = Number(n) || 0;
  const abs = Math.abs(v);
  const sign = v < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  return `${sign}$${Math.round(abs).toLocaleString()}`;
}

export default function ResultsPanel({ result }) {
  const chartData = useMemo(
    () => [
      { name: "Unused Seats", value: result.estimated_seat_waste, description: "Licenses still active for departed or inactive users." },
      { name: "Integrations & lock-in", value: result.estimated_integration_waste, description: "Enterprise-only integrations and vendor lock-in fees." },
      { name: "Overage & hidden fees", value: result.estimated_overage_and_hidden_fees, description: "API overages, seat overages, hidden add-ons." },
      { name: "Unused features", value: result.feature_waste, description: "Premium tiers paid for, features rarely used." },
    ],
    [result]
  );

  const emailSent = result?.email_status?.sent;
  const vs = result.vs_benchmark;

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
            Results for {result.company_name}
          </div>
          <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight" style={{ fontFamily: "Manrope" }}>
            You're overpaying by{" "}
            <span className="text-[#CCFF00] tabular-nums" data-testid="results-waste-amount">
              {fmtMoney(result.total_estimated_waste)}
            </span>{" "}
            a year
          </h2>
          <p className="mt-4 text-white/60 max-w-2xl mx-auto">
            That's <span className="text-white font-semibold">{result.pct_budget_wasted}%</span> of your{" "}
            <span className="tabular-nums">{fmtMoney(result.annual_saas_spend)}</span> annual SaaS budget.
            Here's where it's leaking.
          </p>

          {/* Email delivery badge */}
          <div
            className={`mt-5 inline-flex items-center gap-2 text-xs px-3 py-1.5 rounded-full border ${
              emailSent
                ? "bg-[#CCFF00]/10 border-[#CCFF00]/30 text-[#CCFF00]"
                : "bg-white/5 border-white/15 text-white/60"
            }`}
            data-testid="email-status-badge"
          >
            <Mail className="w-3.5 h-3.5" />
            {emailSent
              ? `Detailed report sent to ${result.email}`
              : "We'll email a detailed report shortly"}
          </div>
        </div>

        <div className="grid lg:grid-cols-5 gap-8">
          {/* Chart + breakdown */}
          <div className="lg:col-span-3 bg-[#121A38] border border-white/10 rounded-2xl p-6 md:p-8">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-lg" style={{ fontFamily: "Manrope" }}>
                Where your spend is leaking
              </h3>
              <span className="text-xs px-2 py-1 rounded-md bg-[#00E5FF]/10 text-[#00E5FF] font-mono">
                {result.num_saas_tools} tools · {result.company_size} emp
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
                {chartData.map((b, i) => (
                  <li
                    key={b.name}
                    className="flex items-start gap-3 p-3 rounded-lg bg-[#1A2548]/60 border border-white/5"
                  >
                    <span
                      className="w-3 h-3 rounded-full mt-1.5 shrink-0"
                      style={{ background: COLORS[i % COLORS.length] }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center gap-2">
                        <span className="font-semibold text-sm">{b.name}</span>
                        <span className="font-bold tabular-nums text-sm">
                          {fmtMoney(b.value)}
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

          {/* Side metrics */}
          <div className="lg:col-span-2 space-y-4">
            <Stat
              icon={<TrendingUp className="w-4 h-4" />}
              label="Estimated annual savings"
              value={fmtMoney(result.estimated_annual_savings)}
              accent="#CCFF00"
              testid="stat-annual-savings"
              big
            />
            <div className="grid grid-cols-2 gap-3">
              <Stat
                icon={<Target className="w-4 h-4" />}
                label="Recommended spend"
                value={fmtMoney(result.recommended_spend)}
                accent="#00E5FF"
                testid="stat-recommended"
              />
              <Stat
                icon={<Users className="w-4 h-4" />}
                label="Your $ / employee"
                value={fmtMoney(result.their_cost_per_employee)}
                accent="#FFB800"
                testid="stat-cost-per-employee"
              />
              <Stat
                icon={<Scale className="w-4 h-4" />}
                label="Benchmark $ / emp"
                value={fmtMoney(result.industry_benchmark_per_employee)}
                accent="#00E5FF"
                testid="stat-benchmark"
              />
              <Stat
                icon={
                  vs > 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />
                }
                label={vs > 0 ? "Over benchmark" : "Under benchmark"}
                value={fmtMoney(vs)}
                accent={vs > 0 ? "#FF6B9D" : "#CCFF00"}
                testid="stat-vs-benchmark"
              />
            </div>

            <div className="bg-gradient-to-br from-[#121A38] to-[#1A2548] border border-white/10 rounded-2xl p-5">
              <div className="flex items-center gap-2 text-[#CCFF00] mb-2">
                <CheckCircle2 className="w-4 h-4" />
                <span className="text-xs font-mono uppercase tracking-widest">
                  What this means
                </span>
              </div>
              <p className="text-sm text-white/70 leading-relaxed">
                {vs > 0 ? (
                  <>
                    You're spending <b className="text-white">{fmtMoney(Math.abs(vs))}</b>{" "}
                    <b className="text-[#FF6B9D]">more</b> per employee than similar
                    {` ${result.company_size} `}companies. The good news: most of that gap
                    is recoverable through consolidation.
                  </>
                ) : (
                  <>
                    You're spending <b className="text-white">{fmtMoney(Math.abs(vs))}</b>{" "}
                    <b className="text-[#CCFF00]">less</b> per employee than similar
                    {` ${result.company_size} `}companies. Still — there's meaningful
                    waste inside your stack worth recovering.
                  </>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Stat({ icon, label, value, accent, testid, big }) {
  return (
    <div
      data-testid={testid}
      className={`bg-[#121A38] border border-white/10 rounded-xl ${big ? "p-5" : "p-4"}`}
    >
      <div className="flex items-center gap-2 text-xs text-white/50 mb-2">
        <span style={{ color: accent }}>{icon}</span>
        {label}
      </div>
      <div
        className={`font-extrabold tabular-nums ${big ? "text-3xl" : "text-xl"}`}
        style={{ color: accent, fontFamily: "Manrope" }}
      >
        {value}
      </div>
    </div>
  );
}
