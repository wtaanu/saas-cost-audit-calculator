# CostAudit — SaaS Cost Audit Landing Page

## Original Problem Statement
Build a high-conversion landing page for a free SaaS Cost Audit tool with embedded calculator (hero), pain-agitation, value props, social proof, 3-step process, FAQ, and final CTA. Copy uses specific dollar figures, short sentences, conversion-focused. User chose: MongoDB + Resend (placeholder key) + Modern SaaS dark navy/electric accent design.

## Architecture
- **Frontend:** React 19 + Tailwind, sections in `/app/frontend/src/components/landing/*`, page in `/app/frontend/src/pages/Landing.jsx`
- **Backend:** FastAPI on `/api/*`, audit math in `calculate_audit()`, MongoDB collections `audits` and `leads`
- **Email:** Resend integration scaffolded; gracefully degrades when `RESEND_API_KEY` empty (lead still saved)

## Implemented (Dec 2025)
- Hero with interactive calculator (tools range, spend, employees, usage slider)
- POST /api/audit/calculate, GET /api/audit/{id}, POST /api/audit/lead, GET /api/admin/leads
- Results panel: waste figure, recharts pie breakdown, 4 stat cards, lead capture form, quick wins
- Pain section, 5-card value props bento, social proof (logo marquee + testimonial), how-it-works, FAQ accordion, final CTA, footer
- Manrope + Work Sans fonts, dark navy + cyan/lime accent palette
- All interactive elements have data-testid

## Backlog / P1
- Wire actual `RESEND_API_KEY` to enable detailed audit emails
- Add PDF generation for downloadable roadmap
- Auth + admin dashboard for /api/admin/leads
- Exit-intent popup ("Want the audit without email?")
- Tool-specific input (per-tool entries) for higher accuracy

## P2
- Trust badges (SOC 2/ISO 27001 once available)
- A/B test headline variants
- YouTube video embed in hero (pending link)
