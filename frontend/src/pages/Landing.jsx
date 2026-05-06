import React, { useState, useRef } from "react";
import Header from "@/components/landing/Header";
import Hero from "@/components/landing/Hero";
import ResultsPanel from "@/components/landing/ResultsPanel";
import PainSection from "@/components/landing/PainSection";
import ValueProps from "@/components/landing/ValueProps";
import SocialProof from "@/components/landing/SocialProof";
import HowItWorks from "@/components/landing/HowItWorks";
import FAQSection from "@/components/landing/FAQSection";
import FinalCTA from "@/components/landing/FinalCTA";
import Footer from "@/components/landing/Footer";

export default function Landing() {
  const [auditResult, setAuditResult] = useState(null);
  const resultsRef = useRef(null);
  const calculatorRef = useRef(null);

  const handleAuditComplete = (result) => {
    setAuditResult(result);
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 120);
  };

  const scrollToCalculator = () => {
    calculatorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="min-h-screen bg-[#0A1128] text-white" data-testid="landing-page">
      <Header onCtaClick={scrollToCalculator} />
      <main>
        <Hero
          ref={calculatorRef}
          onAuditComplete={handleAuditComplete}
        />
        <div ref={resultsRef}>
          {auditResult && <ResultsPanel result={auditResult} />}
        </div>
        <PainSection onCtaClick={scrollToCalculator} />
        <ValueProps />
        <SocialProof />
        <HowItWorks />
        <FAQSection />
        <FinalCTA onCtaClick={scrollToCalculator} />
        <Footer />
      </main>
    </div>
  );
}
