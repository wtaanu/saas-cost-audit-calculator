import React from "react";
import {
  SiFigma,
  SiNotion,
  SiStripe,
  SiLoom,
  SiHubspot,
  SiIntercom,
  SiTypeform,
} from "react-icons/si";
import { Quote } from "lucide-react";

const LOGOS = [
  { Icon: SiFigma, label: "Figma" },
  { Icon: SiNotion, label: "Notion" },
  { Icon: SiStripe, label: "Stripe" },
  { Icon: SiLoom, label: "Loom" },
  { Icon: SiHubspot, label: "HubSpot" },
  { Icon: SiIntercom, label: "Intercom" },
  { Icon: SiTypeform, label: "Typeform" },
];

export default function SocialProof() {
  // duplicated for marquee
  const marquee = [...LOGOS, ...LOGOS];

  return (
    <section
      data-testid="social-proof-section"
      className="relative py-24 md:py-32 bg-[#0A1128]"
    >
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-mono uppercase tracking-[0.3em] text-white/40 mb-4">
            Trusted by finance &amp; ops teams at*
          </p>
        </div>

        {/* Logo marquee */}
        <div
          className="relative overflow-hidden mask-fade"
          style={{
            maskImage:
              "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)",
            WebkitMaskImage:
              "linear-gradient(90deg, transparent, #000 12%, #000 88%, transparent)",
          }}
          data-testid="logo-marquee"
        >
          <div className="marquee-track flex items-center gap-16 py-4">
            {marquee.map(({ Icon, label }, i) => (
              <div
                key={`${label}-${i}`}
                className="flex items-center gap-3 text-white/60 hover:text-white transition-colors"
              >
                <Icon className="w-7 h-7" />
                <span className="text-xl font-semibold tracking-tight" style={{ fontFamily: "Manrope" }}>
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-center text-[11px] text-white/30 mt-3">
          *Illustrative examples — logos are trademarks of their respective owners.
        </p>

        {/* Testimonial */}
        <div className="mt-20 grid lg:grid-cols-5 gap-8 items-center">
          <div className="lg:col-span-3 bg-[#121A38] border border-white/10 rounded-2xl p-8 md:p-12 relative">
            <Quote className="absolute top-6 right-8 w-12 h-12 text-[#00E5FF]/20" />
            <blockquote
              className="text-2xl md:text-3xl leading-snug font-medium tracking-tight"
              style={{ fontFamily: "Manrope" }}
              data-testid="testimonial-quote"
            >
              "This audit identified <span className="text-[#CCFF00]">$147K</span> in wasted
              spend we didn't know about. We cut 8 tools, kept the critical
              ones, and repurposed the savings into headcount. Best 5 minutes
              we spent."
            </blockquote>
            <div className="flex items-center gap-4 mt-8 pt-6 border-t border-white/10">
              <img
                src="https://images.unsplash.com/photo-1581065178047-8ee15951ede6?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzl8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjBhc2lhbiUyMGJ1c2luZXNzJTIwd29tYW4lMjBwb3J0cmFpdHxlbnwwfHx8fDE3NzgwNTIwOTF8MA&ixlib=rb-4.1.0&q=85"
                alt="Sarah Chen"
                className="w-12 h-12 rounded-full object-cover border-2 border-[#00E5FF]/30"
              />
              <div>
                <div className="font-bold">Sarah Chen</div>
                <div className="text-sm text-white/50">
                  VP of Operations · InsureNow (Series B, 120 employees)
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-4" data-testid="proof-stats">
            <div className="bg-[#121A38] border border-white/10 rounded-2xl p-6">
              <div className="text-5xl font-extrabold text-[#00E5FF] tabular-nums" style={{ fontFamily: "Manrope" }}>
                2,000+
              </div>
              <p className="text-sm text-white/60 mt-2">
                companies have run this audit
              </p>
            </div>
            <div className="bg-[#121A38] border border-white/10 rounded-2xl p-6">
              <div className="text-5xl font-extrabold text-[#CCFF00] tabular-nums" style={{ fontFamily: "Manrope" }}>
                $82K
              </div>
              <p className="text-sm text-white/60 mt-2">
                cut from SaaS spend on average, per year
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
