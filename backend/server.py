from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import asyncio
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone

import resend


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Resend setup (key optional — placeholder mode supported)
RESEND_API_KEY = os.environ.get('RESEND_API_KEY', '').strip()
SENDER_EMAIL = os.environ.get('SENDER_EMAIL', 'onboarding@resend.dev')
if RESEND_API_KEY:
    resend.api_key = RESEND_API_KEY

app = FastAPI(title="SaaS Cost Audit API")
api_router = APIRouter(prefix="/api")

# Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


# =========================
# Models
# =========================
class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class StatusCheckCreate(BaseModel):
    client_name: str


class AuditInput(BaseModel):
    """Inputs from the hero calculator."""
    tools_range: str = Field(..., description="One of '5-15', '16-30', '30-50', '50+'")
    annual_spend_usd: float = Field(..., ge=0, description="Approximate annual SaaS spend in USD")
    employees: int = Field(..., ge=1)
    feature_usage_pct: int = Field(..., ge=0, le=100, description="Self-reported feature usage %")


class AuditBreakdownItem(BaseModel):
    category: str
    amount: float
    description: str


class AuditResult(BaseModel):
    id: str
    inputs: AuditInput
    estimated_tools: int
    annual_spend_usd: float
    wasted_spend_usd: float
    waste_pct: float
    benchmark_spend_per_employee: float
    your_spend_per_employee: float
    breakdown: List[AuditBreakdownItem]
    quick_wins: List[str]
    consolidation_targets: int
    headline_savings_year: float
    created_at: str


class LeadCapture(BaseModel):
    audit_id: str
    email: EmailStr
    company: Optional[str] = None
    role: Optional[str] = None


# =========================
# Audit calculation
# =========================
def _estimate_tools(tools_range: str) -> int:
    mapping = {
        "5-15": 10,
        "16-30": 23,
        "30-50": 40,
        "50+": 65,
    }
    return mapping.get(tools_range, 20)


def calculate_audit(inputs: AuditInput) -> Dict[str, Any]:
    tools = _estimate_tools(inputs.tools_range)
    spend = float(inputs.annual_spend_usd)
    employees = max(1, int(inputs.employees))
    usage = max(0, min(100, int(inputs.feature_usage_pct)))

    # Waste model — explainable, deterministic
    unused_seats_pct = 0.18  # avg ghost-seat waste
    overlap_pct = min(0.06 + (tools / 200), 0.22)  # more tools => more overlap
    unused_features_pct = max(0.0, (100 - usage) / 100) * 0.20  # capped contribution
    abandoned_tools_pct = 0.05

    total_waste_pct = unused_seats_pct + overlap_pct + unused_features_pct + abandoned_tools_pct
    total_waste_pct = min(total_waste_pct, 0.55)  # cap at 55%

    wasted = round(spend * total_waste_pct, 2)

    breakdown = [
        AuditBreakdownItem(
            category="Unused Seats",
            amount=round(spend * unused_seats_pct, 2),
            description="Licenses still active for departed or inactive employees.",
        ),
        AuditBreakdownItem(
            category="Tool Overlap",
            amount=round(spend * overlap_pct, 2),
            description="Redundant platforms with overlapping functionality.",
        ),
        AuditBreakdownItem(
            category="Unused Features",
            amount=round(spend * unused_features_pct, 2),
            description="Premium tiers paid for, features rarely used.",
        ),
        AuditBreakdownItem(
            category="Abandoned Tools",
            amount=round(spend * abandoned_tools_pct, 2),
            description="Subscriptions still billing for deprecated tools.",
        ),
    ]

    your_spend_per_emp = round(spend / employees, 2)
    benchmark_spend_per_emp = 7800.0  # mid-market benchmark in USD/employee/year

    consolidation_targets = max(2, round(tools * 0.15))
    headline_savings_year = round(wasted * 0.7, 2)  # realistic capture

    quick_wins = [
        "Audit and revoke licenses for users inactive 30+ days.",
        "Identify the top 3 overlapping tools and pick one to deprecate.",
        "Negotiate annual contracts coming up for renewal in next 60 days.",
    ]

    return {
        "estimated_tools": tools,
        "annual_spend_usd": spend,
        "wasted_spend_usd": wasted,
        "waste_pct": round(total_waste_pct * 100, 1),
        "benchmark_spend_per_employee": benchmark_spend_per_emp,
        "your_spend_per_employee": your_spend_per_emp,
        "breakdown": [b.model_dump() for b in breakdown],
        "quick_wins": quick_wins,
        "consolidation_targets": consolidation_targets,
        "headline_savings_year": headline_savings_year,
    }


# =========================
# Email helpers
# =========================
def _build_audit_email_html(result: Dict[str, Any], company: Optional[str]) -> str:
    rows = "".join(
        f"""
        <tr>
            <td style="padding:10px 0;color:#0A1128;font-family:Arial,sans-serif;font-size:14px;">{b['category']}</td>
            <td style="padding:10px 0;color:#0A1128;font-family:Arial,sans-serif;font-size:14px;text-align:right;font-weight:600;">${b['amount']:,.0f}</td>
        </tr>
        """
        for b in result["breakdown"]
    )
    company_line = f"for {company}" if company else ""
    return f"""
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#0A1128;padding:32px;font-family:Arial,sans-serif;">
      <tr><td>
        <table width="600" align="center" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border-radius:16px;padding:32px;">
          <tr><td>
            <p style="color:#00A0B2;font-size:12px;letter-spacing:2px;margin:0 0 8px;">YOUR SAAS COST AUDIT</p>
            <h1 style="color:#0A1128;font-size:28px;margin:0 0 16px;">Estimated wasted spend {company_line}: ${result['wasted_spend_usd']:,.0f}</h1>
            <p style="color:#4A5568;font-size:14px;line-height:22px;margin:0 0 24px;">
              Based on your inputs, we estimate {result['waste_pct']}% of your annual SaaS budget is recoverable.
              Realistic year-one capture: <b>${result['headline_savings_year']:,.0f}</b>.
            </p>
            <table width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #E2E8F0;border-bottom:1px solid #E2E8F0;margin:16px 0;">
              {rows}
            </table>
            <h3 style="color:#0A1128;font-size:16px;margin:24px 0 8px;">Quick wins this week</h3>
            <ul style="color:#4A5568;font-size:14px;line-height:22px;padding-left:20px;margin:0;">
              {''.join(f'<li>{w}</li>' for w in result['quick_wins'])}
            </ul>
            <p style="color:#718096;font-size:12px;margin-top:32px;">Consolidation targets identified: {result['consolidation_targets']} tools.</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
    """


async def send_audit_email(to_email: str, result: Dict[str, Any], company: Optional[str]) -> Dict[str, Any]:
    if not RESEND_API_KEY:
        return {"sent": False, "reason": "RESEND_API_KEY not configured"}
    params = {
        "from": SENDER_EMAIL,
        "to": [to_email],
        "subject": f"Your SaaS Cost Audit — ${result['wasted_spend_usd']:,.0f} in recoverable spend",
        "html": _build_audit_email_html(result, company),
    }
    try:
        email = await asyncio.to_thread(resend.Emails.send, params)
        return {"sent": True, "email_id": email.get("id")}
    except Exception as e:
        logger.error(f"Resend send failed: {e}")
        return {"sent": False, "reason": str(e)}


# =========================
# Routes
# =========================
@api_router.get("/")
async def root():
    return {"message": "SaaS Cost Audit API", "version": "1.0"}


@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_obj = StatusCheck(client_name=input.client_name)
    doc = status_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    await db.status_checks.insert_one(doc)
    return status_obj


@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    rows = await db.status_checks.find({}, {"_id": 0}).to_list(1000)
    for r in rows:
        if isinstance(r.get('timestamp'), str):
            r['timestamp'] = datetime.fromisoformat(r['timestamp'])
    return rows


@api_router.post("/audit/calculate", response_model=AuditResult)
async def calculate_audit_endpoint(payload: AuditInput):
    result = calculate_audit(payload)
    audit_id = str(uuid.uuid4())
    doc = {
        "id": audit_id,
        "inputs": payload.model_dump(),
        **result,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.audits.insert_one(doc.copy())
    return AuditResult(**{
        "id": audit_id,
        "inputs": payload,
        **result,
        "created_at": doc["created_at"],
    })


@api_router.get("/audit/{audit_id}", response_model=AuditResult)
async def get_audit(audit_id: str):
    doc = await db.audits.find_one({"id": audit_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Audit not found")
    return AuditResult(**doc)


@api_router.post("/audit/lead")
async def capture_lead(payload: LeadCapture):
    audit = await db.audits.find_one({"id": payload.audit_id}, {"_id": 0})
    if not audit:
        raise HTTPException(status_code=404, detail="Audit not found. Calculate first.")

    lead_doc = {
        "id": str(uuid.uuid4()),
        "audit_id": payload.audit_id,
        "email": payload.email,
        "company": payload.company,
        "role": payload.role,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.leads.insert_one(lead_doc.copy())

    email_status = await send_audit_email(payload.email, audit, payload.company)

    return {
        "ok": True,
        "lead_id": lead_doc["id"],
        "email_status": email_status,
        "preview_summary": {
            "wasted_spend_usd": audit["wasted_spend_usd"],
            "headline_savings_year": audit["headline_savings_year"],
        },
    }


@api_router.get("/admin/leads")
async def list_leads():
    rows = await db.leads.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return {"count": len(rows), "leads": rows}


# Include router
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
