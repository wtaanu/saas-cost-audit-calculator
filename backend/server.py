from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import asyncio
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any, Literal
import uuid
from datetime import datetime, timezone

import resend


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Resend configuration
RESEND_API_KEY = os.environ.get('RESEND_API_KEY', '').strip()
RESEND_FROM_EMAIL = os.environ.get('RESEND_FROM_EMAIL') or os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')
RESEND_FROM_NAME = os.environ.get('RESEND_FROM_NAME', '').strip()
RESEND_REPLY_TO = os.environ.get('RESEND_REPLY_TO', '').strip()
if RESEND_API_KEY:
    resend.api_key = RESEND_API_KEY

app = FastAPI(title="SaaS Cost Audit API")
api_router = APIRouter(prefix="/api")

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


# =========================
# Constants / Waste Model
# =========================
SEAT_WASTE_RATE = 0.25
INTEGRATION_WASTE_RATE = 0.10
OVERAGE_WASTE_RATE = 0.08
RECOVERY_RATE = 0.70  # portion of waste that is actually recoverable

COMPANY_SIZES = ["10-50", "50-100", "100-250", "250-500", "500+"]
CompanySize = Literal["10-50", "50-100", "100-250", "250-500", "500+"]

BENCHMARK_SEED = [
    {"company_size": "10-50",   "avg_annual_spend_usd": 25000.0,  "avg_cost_per_employee": 1000.0, "industry_waste_pct": 32.0},
    {"company_size": "50-100",  "avg_annual_spend_usd": 75000.0,  "avg_cost_per_employee": 1000.0, "industry_waste_pct": 32.0},
    {"company_size": "100-250", "avg_annual_spend_usd": 200000.0, "avg_cost_per_employee": 1000.0, "industry_waste_pct": 32.0},
    {"company_size": "250-500", "avg_annual_spend_usd": 400000.0, "avg_cost_per_employee": 1000.0, "industry_waste_pct": 32.0},
    {"company_size": "500+",    "avg_annual_spend_usd": 750000.0, "avg_cost_per_employee": 1000.0, "industry_waste_pct": 32.0},
]


# =========================
# Models
# =========================
class SubmissionInput(BaseModel):
    """Matches the 7 user-provided fields from the calculator form."""
    company_name: str = Field(..., min_length=1, max_length=200)
    num_saas_tools: int = Field(..., ge=1, le=1000)
    annual_saas_spend: float = Field(..., ge=0, description="USD")
    num_employees: int = Field(..., ge=1)
    feature_usage_pct: float = Field(40.0, ge=0, le=100, description="0–100; default 40")
    email: EmailStr
    company_size: CompanySize


class SubmissionResult(BaseModel):
    """Full computed submission matching the Airtable-style schema in the spec."""
    id: str
    # inputs
    company_name: str
    num_saas_tools: int
    annual_saas_spend: float
    num_employees: int
    feature_usage_pct: float
    email: EmailStr
    company_size: CompanySize
    # computed (Fields 8–18)
    estimated_seat_waste: float
    estimated_integration_waste: float
    estimated_overage_and_hidden_fees: float
    feature_waste: float
    total_estimated_waste: float
    pct_budget_wasted: float
    recommended_spend: float
    estimated_annual_savings: float
    their_cost_per_employee: float
    industry_benchmark_per_employee: float
    vs_benchmark: float
    # meta
    email_status: Dict[str, Any] = Field(default_factory=dict)
    created_at: str


class Benchmark(BaseModel):
    company_size: CompanySize
    avg_annual_spend_usd: float
    avg_cost_per_employee: float
    industry_waste_pct: float


# =========================
# Startup: seed benchmarks
# =========================
@app.on_event("startup")
async def seed_benchmarks():
    existing = await db.benchmarks.count_documents({})
    if existing == 0:
        await db.benchmarks.insert_many([b.copy() for b in BENCHMARK_SEED])
        logger.info("Seeded %d benchmark rows", len(BENCHMARK_SEED))


# =========================
# Computation
# =========================
async def _lookup_benchmark(company_size: str) -> Dict[str, Any]:
    doc = await db.benchmarks.find_one({"company_size": company_size}, {"_id": 0})
    if not doc:
        # fallback if benchmarks weren't seeded
        for b in BENCHMARK_SEED:
            if b["company_size"] == company_size:
                return b
        return {"company_size": company_size, "avg_annual_spend_usd": 0.0,
                "avg_cost_per_employee": 0.0, "industry_waste_pct": 32.0}
    return doc


def _round2(v: float) -> float:
    return round(float(v), 2)


async def compute_submission(inp: SubmissionInput) -> Dict[str, Any]:
    spend = float(inp.annual_saas_spend)
    employees = max(1, int(inp.num_employees))
    usage_frac = max(0.0, min(1.0, float(inp.feature_usage_pct) / 100.0))

    seat_waste = spend * SEAT_WASTE_RATE
    integration_waste = spend * INTEGRATION_WASTE_RATE
    overage_waste = spend * OVERAGE_WASTE_RATE
    feature_waste = spend * (1.0 - usage_frac)

    total_waste = seat_waste + integration_waste + overage_waste + feature_waste
    pct_wasted = (total_waste / spend * 100.0) if spend > 0 else 0.0
    recommended_spend = spend - (total_waste * RECOVERY_RATE)
    annual_savings = total_waste * RECOVERY_RATE
    their_cpe = spend / employees
    benchmark = await _lookup_benchmark(inp.company_size)
    bench_cpe = float(benchmark.get("avg_cost_per_employee", 0.0))
    vs_benchmark = their_cpe - bench_cpe

    return {
        "estimated_seat_waste": _round2(seat_waste),
        "estimated_integration_waste": _round2(integration_waste),
        "estimated_overage_and_hidden_fees": _round2(overage_waste),
        "feature_waste": _round2(feature_waste),
        "total_estimated_waste": _round2(total_waste),
        "pct_budget_wasted": _round2(pct_wasted),
        "recommended_spend": _round2(recommended_spend),
        "estimated_annual_savings": _round2(annual_savings),
        "their_cost_per_employee": _round2(their_cpe),
        "industry_benchmark_per_employee": _round2(bench_cpe),
        "vs_benchmark": _round2(vs_benchmark),
    }


# =========================
# Email
# =========================
def _fmt_money(n: float) -> str:
    return f"${n:,.0f}"


def _build_email_html(sub: Dict[str, Any]) -> str:
    vs = sub["vs_benchmark"]
    vs_line = (
        f"You spend <b>{_fmt_money(abs(vs))}</b> <b>more</b> per employee than similar companies."
        if vs > 0 else
        f"You spend <b>{_fmt_money(abs(vs))}</b> <b>less</b> per employee than similar companies."
    )
    return f"""
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#0A1128;padding:32px;font-family:Arial,sans-serif;">
      <tr><td>
        <table width="600" align="center" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border-radius:16px;padding:32px;">
          <tr><td>
            <p style="color:#00A0B2;font-size:12px;letter-spacing:2px;margin:0 0 8px;">YOUR SAAS COST AUDIT</p>
            <h1 style="color:#0A1128;font-size:26px;margin:0 0 8px;">{sub['company_name']}</h1>
            <p style="color:#4A5568;font-size:14px;margin:0 0 24px;">
              Based on your inputs, here's your instant audit snapshot.
            </p>

            <table width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #E2E8F0;margin:0 0 16px;">
              <tr><td style="padding:14px 0;color:#4A5568;">Total estimated waste</td>
                  <td style="padding:14px 0;text-align:right;color:#0A1128;font-weight:700;">{_fmt_money(sub['total_estimated_waste'])}</td></tr>
              <tr><td style="padding:14px 0;color:#4A5568;border-top:1px solid #E2E8F0;">% of budget wasted</td>
                  <td style="padding:14px 0;text-align:right;color:#0A1128;font-weight:700;border-top:1px solid #E2E8F0;">{sub['pct_budget_wasted']:.1f}%</td></tr>
              <tr><td style="padding:14px 0;color:#4A5568;border-top:1px solid #E2E8F0;">Estimated annual savings</td>
                  <td style="padding:14px 0;text-align:right;color:#0A7A2B;font-weight:700;border-top:1px solid #E2E8F0;">{_fmt_money(sub['estimated_annual_savings'])}</td></tr>
              <tr><td style="padding:14px 0;color:#4A5568;border-top:1px solid #E2E8F0;">Recommended spend</td>
                  <td style="padding:14px 0;text-align:right;color:#0A1128;font-weight:700;border-top:1px solid #E2E8F0;">{_fmt_money(sub['recommended_spend'])}</td></tr>
              <tr><td style="padding:14px 0;color:#4A5568;border-top:1px solid #E2E8F0;">Your cost per employee</td>
                  <td style="padding:14px 0;text-align:right;color:#0A1128;font-weight:700;border-top:1px solid #E2E8F0;">{_fmt_money(sub['their_cost_per_employee'])}</td></tr>
              <tr><td style="padding:14px 0;color:#4A5568;border-top:1px solid #E2E8F0;">Industry benchmark (your size)</td>
                  <td style="padding:14px 0;text-align:right;color:#0A1128;font-weight:700;border-top:1px solid #E2E8F0;">{_fmt_money(sub['industry_benchmark_per_employee'])}</td></tr>
            </table>

            <p style="color:#4A5568;font-size:14px;line-height:22px;margin:16px 0 0;">{vs_line}</p>

            <h3 style="color:#0A1128;font-size:16px;margin:28px 0 8px;">Waste breakdown</h3>
            <ul style="color:#4A5568;font-size:14px;line-height:22px;padding-left:20px;margin:0;">
              <li>Unused seats: {_fmt_money(sub['estimated_seat_waste'])}</li>
              <li>Integrations &amp; lock-in: {_fmt_money(sub['estimated_integration_waste'])}</li>
              <li>Overage &amp; hidden fees: {_fmt_money(sub['estimated_overage_and_hidden_fees'])}</li>
              <li>Unused features: {_fmt_money(sub['feature_waste'])}</li>
            </ul>

            <p style="color:#718096;font-size:11px;margin-top:32px;">
              Sent by Anutech Labs. Reply to this email if you'd like a 20-min strategy review.
            </p>
          </td></tr>
        </table>
      </td></tr>
    </table>
    """


async def send_submission_email(to_email: str, sub: Dict[str, Any]) -> Dict[str, Any]:
    if not RESEND_API_KEY:
        return {"sent": False, "reason": "RESEND_API_KEY not configured"}

    from_field = (
        f"{RESEND_FROM_NAME} <{RESEND_FROM_EMAIL}>"
        if RESEND_FROM_NAME else RESEND_FROM_EMAIL
    )
    params: Dict[str, Any] = {
        "from": from_field,
        "to": [to_email],
        "subject": f"Your SaaS Cost Audit — {_fmt_money(sub['total_estimated_waste'])} in recoverable spend",
        "html": _build_email_html(sub),
    }
    if RESEND_REPLY_TO:
        params["reply_to"] = RESEND_REPLY_TO
    try:
        email = await asyncio.to_thread(resend.Emails.send, params)
        return {"sent": True, "email_id": email.get("id")}
    except Exception as e:
        logger.error("Resend send failed: %s", e)
        return {"sent": False, "reason": str(e)}


# =========================
# Routes
# =========================
@api_router.get("/")
async def root():
    return {"message": "SaaS Cost Audit API", "version": "2.0"}


@api_router.get("/benchmarks", response_model=List[Benchmark])
async def list_benchmarks():
    rows = await db.benchmarks.find({}, {"_id": 0}).to_list(100)
    rows.sort(key=lambda r: COMPANY_SIZES.index(r["company_size"]) if r.get("company_size") in COMPANY_SIZES else 99)
    return rows


@api_router.post("/submissions", response_model=SubmissionResult)
async def create_submission(payload: SubmissionInput):
    computed = await compute_submission(payload)
    sub_id = str(uuid.uuid4())
    created_at = datetime.now(timezone.utc).isoformat()

    doc: Dict[str, Any] = {
        "id": sub_id,
        **payload.model_dump(),
        **computed,
        "email_status": {},
        "created_at": created_at,
    }

    # Send email (best-effort, don't fail the request if Resend errors)
    email_status = await send_submission_email(payload.email, doc)
    doc["email_status"] = email_status

    await db.submissions.insert_one(doc.copy())
    return SubmissionResult(**doc)


@api_router.get("/submissions/{submission_id}", response_model=SubmissionResult)
async def get_submission(submission_id: str):
    doc = await db.submissions.find_one({"id": submission_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Submission not found")
    return SubmissionResult(**doc)


@api_router.get("/admin/submissions")
async def list_submissions():
    rows = await db.submissions.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return {"count": len(rows), "submissions": rows}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
