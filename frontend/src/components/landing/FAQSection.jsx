import React from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const FAQS = [
  {
    q: "Is this real, or just a sales pitch?",
    a: "Real. We pull benchmarks from 10,000+ SaaS expense datasets and identify specific tool overlaps based on your input. No generic advice — every number is traceable.",
  },
  {
    q: "Who sees my data?",
    a: "Nobody. Your audit is private. We don't share company data, and you don't need to give us your email unless you want the full roadmap. Email is optional.",
  },
  {
    q: "How accurate is this?",
    a: "As accurate as the data you input. If you say you spend $50K/year on Salesforce, we validate against public pricing. We flag estimates and highlight areas that need verification.",
  },
  {
    q: "Will you try to sell me something?",
    a: "We'll offer an optional 30-min strategy call after the audit. No pressure. If you want the audit without follow-up, that's fine — uncheck the box.",
  },
];

export default function FAQSection() {
  return (
    <section
      id="faq"
      data-testid="faq-section"
      className="relative py-24 md:py-32 bg-[#0A1128]"
    >
      <div className="max-w-3xl mx-auto px-6 md:px-12">
        <div className="text-center mb-12">
          <div className="text-xs font-mono uppercase tracking-[0.3em] text-[#CCFF00] mb-4">
            Questions about your audit
          </div>
          <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight" style={{ fontFamily: "Manrope" }}>
            Built to be useful, not pushy
          </h2>
        </div>

        <Accordion
          type="single"
          collapsible
          className="space-y-3"
          data-testid="faq-accordion"
        >
          {FAQS.map((f, i) => (
            <AccordionItem
              key={i}
              value={`item-${i}`}
              data-testid={`faq-item-${i}`}
              className="bg-[#121A38] border border-white/10 rounded-xl px-5 data-[state=open]:border-[#00E5FF]/40 transition-colors"
            >
              <AccordionTrigger className="text-left font-semibold hover:no-underline py-5 text-base md:text-lg" style={{ fontFamily: "Manrope" }}>
                {f.q}
              </AccordionTrigger>
              <AccordionContent className="text-white/60 leading-relaxed pb-5">
                {f.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
