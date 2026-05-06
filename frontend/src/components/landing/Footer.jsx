import React from "react";
import { Wallet } from "lucide-react";

export default function Footer() {
  return (
    <footer
      data-testid="site-footer"
      className="bg-[#08102A] border-t border-white/10 py-12"
    >
      <div className="max-w-7xl mx-auto px-6 md:px-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-md bg-[#00E5FF] text-[#0A1128] grid place-items-center">
            <Wallet className="w-3.5 h-3.5" strokeWidth={2.5} />
          </span>
          <span className="font-bold tracking-tight" style={{ fontFamily: "Manrope" }}>
            CostAudit
          </span>
          <span className="text-white/40 text-sm ml-3">
            © {new Date().getFullYear()} — Built for finance &amp; ops teams.
          </span>
        </div>
        <div className="flex items-center gap-6 text-sm text-white/50">
          <a href="#why" className="hover:text-white transition-colors">Why audit</a>
          <a href="#process" className="hover:text-white transition-colors">Process</a>
          <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
          <a href="#" className="hover:text-white transition-colors">Privacy</a>
        </div>
      </div>
    </footer>
  );
}
