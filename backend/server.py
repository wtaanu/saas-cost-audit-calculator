from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request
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
from datetime import datetime, timezone, timedelta

import bcrypt
import jwt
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
# Auth (JWT)
# =========================
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "").strip().lower()
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "")
JWT_SECRET = os.environ.get("JWT_SECRET", "")
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_HOURS = 12


def _hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")


def _verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def _create_access_token(email: str) -> str:
    payload = {
        "sub": email,
        "role": "admin",
        "exp": datetime.now(timezone.utc) + timedelta(hours=ACCESS_TOKEN_HOURS),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


async def get_current_admin(request: Request) -> Dict[str, Any]:
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = auth_header[7:]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Session expired. Please log in again.")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

    if payload.get("role") != "admin" or payload.get("sub") != ADMIN_EMAIL:
        raise HTTPException(status_code=403, detail="Forbidden")
    return {"email": payload["sub"], "role": "admin"}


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


@app.on_event("startup")
async def seed_admin():
    if not ADMIN_EMAIL or not ADMIN_PASSWORD or not JWT_SECRET:
        logger.warning("Admin credentials not fully configured in .env; /api/auth/login will reject.")
        return
    existing = await db.admin_users.find_one({"email": ADMIN_EMAIL}, {"_id": 0})
    if existing is None:
        await db.admin_users.insert_one({
            "email": ADMIN_EMAIL,
            "password_hash": _hash_password(ADMIN_PASSWORD),
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info("Seeded admin user %s", ADMIN_EMAIL)
    elif not _verify_password(ADMIN_PASSWORD, existing.get("password_hash", "")):
        await db.admin_users.update_one(
            {"email": ADMIN_EMAIL},
            {"$set": {"password_hash": _hash_password(ADMIN_PASSWORD)}},
        )
        logger.info("Updated admin password hash for %s", ADMIN_EMAIL)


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


CALENDLY_URL = "https://calendly.com/anutechlabs-anulogic/ai-automation-discussion"


def _build_email_html(sub: Dict[str, Any]) -> str:
    return f"""
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#F7F8FA;padding:24px 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;">
      <tr><td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border:1px solid #E5E7EB;border-radius:8px;">
          <tr><td style="padding:32px 36px;color:#111827;font-size:15px;line-height:24px;">
            <p style="margin:0 0 16px;">Hi {sub['company_name']},</p>

            <p style="margin:0 0 20px;">Thanks for running your SaaS cost audit. Here's a quick summary of what we found based on the inputs you shared.</p>

            <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 0 24px;">
              <tr>
                <td style="padding:10px 0;color:#6B7280;">Annual SaaS spend</td>
                <td style="padding:10px 0;text-align:right;color:#111827;">{_fmt_money(sub['annual_saas_spend'])}</td>
              </tr>
              <tr>
                <td style="padding:10px 0;color:#6B7280;border-top:1px solid #E5E7EB;">Estimated waste</td>
                <td style="padding:10px 0;text-align:right;color:#111827;border-top:1px solid #E5E7EB;">{_fmt_money(sub['total_estimated_waste'])} ({sub['pct_budget_wasted']:.1f}% of budget)</td>
              </tr>
              <tr>
                <td style="padding:10px 0;color:#6B7280;border-top:1px solid #E5E7EB;">Potential annual savings</td>
                <td style="padding:10px 0;text-align:right;color:#111827;border-top:1px solid #E5E7EB;">{_fmt_money(sub['estimated_annual_savings'])}</td>
              </tr>
            </table>

            <p style="margin:0 0 10px;color:#111827;">Where the waste is coming from:</p>
            <ul style="margin:0 0 24px;padding-left:20px;color:#374151;">
              <li style="margin-bottom:6px;">Unused seat licenses &mdash; {_fmt_money(sub['estimated_seat_waste'])}</li>
              <li style="margin-bottom:6px;">Enterprise integration and lock-in fees &mdash; {_fmt_money(sub['estimated_integration_waste'])}</li>
              <li style="margin-bottom:6px;">Overage and hidden fees &mdash; {_fmt_money(sub['estimated_overage_and_hidden_fees'])}</li>
              <li style="margin-bottom:6px;">Features paid for but rarely used &mdash; {_fmt_money(sub['feature_waste'])}</li>
            </ul>

            <p style="margin:0 0 20px;color:#374151;">
              By consolidating your stack, most teams recover roughly 70% of this waste within 90 days.
              For {sub['company_name']}, that works out to about {_fmt_money(sub['estimated_annual_savings'])} a year.
            </p>

            <p style="margin:0 0 8px;color:#111827;">If you'd like a 15-minute walkthrough of a 90-day consolidation plan for {sub['company_name']}, just reply to this email and we'll set up a time that works for you.</p>

            <p style="margin:0 0 6px;color:#374151;">Happy to answer any questions &mdash; just reply to this email.</p>
            <p style="margin:0;color:#111827;">Best,<br/>Anutech Labs</p>
          </td></tr>
        </table>

        <table width="560" cellpadding="0" cellspacing="0" style="margin-top:12px;">
          <tr><td style="padding:12px 4px;color:#9CA3AF;font-size:12px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;">
            You received this email because you requested a SaaS cost audit at Anutech Labs.
            Reply to this message if you'd prefer not to receive any follow-ups.
          </td></tr>
        </table>

      </td></tr>
    </table>
    """


def _build_email_text(sub: Dict[str, Any]) -> str:
    return (
        f"Hi {sub['company_name']},\n\n"
        f"Thanks for running your SaaS cost audit. Here's a quick summary based on the inputs you shared.\n\n"
        f"Annual SaaS spend: {_fmt_money(sub['annual_saas_spend'])}\n"
        f"Estimated waste: {_fmt_money(sub['total_estimated_waste'])} ({sub['pct_budget_wasted']:.1f}% of budget)\n"
        f"Potential annual savings: {_fmt_money(sub['estimated_annual_savings'])}\n\n"
        f"Where the waste is coming from:\n"
        f"- Unused seat licenses: {_fmt_money(sub['estimated_seat_waste'])}\n"
        f"- Enterprise integration and lock-in fees: {_fmt_money(sub['estimated_integration_waste'])}\n"
        f"- Overage and hidden fees: {_fmt_money(sub['estimated_overage_and_hidden_fees'])}\n"
        f"- Features paid for but rarely used: {_fmt_money(sub['feature_waste'])}\n\n"
        f"By consolidating your stack, most teams recover roughly 70% of this waste within 90 days. "
        f"For {sub['company_name']}, that works out to about {_fmt_money(sub['estimated_annual_savings'])} a year.\n\n"
        f"If you'd like a 15-minute walkthrough of a 90-day consolidation plan for {sub['company_name']}, "
        f"just reply to this email and we'll set up a time that works for you.\n\n"
        f"Happy to answer any questions -- just reply to this email.\n\n"
        f"Best,\nAnutech Labs\n\n"
        f"---\n"
        f"You received this email because you requested a SaaS cost audit at Anutech Labs. "
        f"Reply to this message if you'd prefer not to receive any follow-ups.\n"
    )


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
        "subject": f"Your SaaS cost audit for {sub['company_name']}",
        "html": _build_email_html(sub),
        "text": _build_email_text(sub),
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
async def list_submissions(_admin: Dict[str, Any] = Depends(get_current_admin)):
    rows = await db.submissions.find({}, {"_id": 0}).sort("created_at", -1).to_list(5000)
    return {"count": len(rows), "submissions": rows}


# =========================
# Auth routes
# =========================
class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class LoginResponse(BaseModel):
    token: str
    email: EmailStr
    role: str
    expires_in_hours: int


@api_router.post("/auth/login", response_model=LoginResponse)
async def admin_login(payload: LoginRequest):
    if not ADMIN_EMAIL or not JWT_SECRET:
        raise HTTPException(status_code=500, detail="Admin auth not configured")
    email = payload.email.strip().lower()
    user = await db.admin_users.find_one({"email": email}, {"_id": 0})
    if not user or not _verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = _create_access_token(email)
    return LoginResponse(token=token, email=email, role="admin", expires_in_hours=ACCESS_TOKEN_HOURS)


@api_router.get("/auth/me")
async def auth_me(admin: Dict[str, Any] = Depends(get_current_admin)):
    return admin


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
