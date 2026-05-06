"""Backend API tests for SaaS Cost Audit app."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL")
if not BASE_URL:
    # fallback to frontend/.env file
    from pathlib import Path
    env = Path("/app/frontend/.env").read_text()
    for line in env.splitlines():
        if line.startswith("REACT_APP_BACKEND_URL="):
            BASE_URL = line.split("=", 1)[1].strip()
            break
BASE_URL = BASE_URL.rstrip("/")
API = f"{BASE_URL}/api"


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


# ---- Health / root ----
class TestRoot:
    def test_root_returns_version(self, session):
        r = session.get(f"{API}/")
        assert r.status_code == 200
        data = r.json()
        assert "version" in data
        assert "message" in data


# ---- Calculator ----
class TestCalculate:
    payload = {
        "tools_range": "16-30",
        "annual_spend_usd": 250000,
        "employees": 120,
        "feature_usage_pct": 55,
    }

    def test_calculate_returns_audit(self, session):
        r = session.post(f"{API}/audit/calculate", json=self.payload)
        assert r.status_code == 200, r.text
        data = r.json()
        # required fields
        for f in [
            "id", "wasted_spend_usd", "breakdown", "quick_wins",
            "headline_savings_year", "your_spend_per_employee",
            "benchmark_spend_per_employee", "waste_pct",
        ]:
            assert f in data, f"missing field {f}"
        assert data["wasted_spend_usd"] > 0
        assert isinstance(data["breakdown"], list) and len(data["breakdown"]) == 4
        assert isinstance(data["quick_wins"], list) and len(data["quick_wins"]) == 3

    def test_math_reasonable(self, session):
        r = session.post(f"{API}/audit/calculate", json=self.payload)
        data = r.json()
        # waste_pct between 5 and 55
        assert 5 <= data["waste_pct"] <= 55
        # breakdown sum approx wasted
        bd_sum = sum(b["amount"] for b in data["breakdown"])
        assert abs(bd_sum - data["wasted_spend_usd"]) <= max(5.0, data["wasted_spend_usd"] * 0.02)
        # per-employee
        assert data["your_spend_per_employee"] == round(250000 / 120, 2)

    def test_invalid_payload_returns_422(self, session):
        bad = dict(self.payload, feature_usage_pct=150)
        r = session.post(f"{API}/audit/calculate", json=bad)
        assert r.status_code == 422

    def test_get_audit_by_id(self, session):
        r = session.post(f"{API}/audit/calculate", json=self.payload)
        audit_id = r.json()["id"]
        g = session.get(f"{API}/audit/{audit_id}")
        assert g.status_code == 200
        assert g.json()["id"] == audit_id
        assert g.json()["wasted_spend_usd"] == r.json()["wasted_spend_usd"]

    def test_get_audit_unknown_404(self, session):
        r = session.get(f"{API}/audit/nope-not-real-id-123")
        assert r.status_code == 404


# ---- Lead capture ----
class TestLead:
    def _create_audit(self, session):
        r = session.post(f"{API}/audit/calculate", json={
            "tools_range": "16-30",
            "annual_spend_usd": 250000,
            "employees": 120,
            "feature_usage_pct": 55,
        })
        return r.json()["id"]

    def test_lead_capture_persists_with_email_degraded(self, session):
        audit_id = self._create_audit(session)
        payload = {
            "audit_id": audit_id,
            "email": "TEST_lead@example.com",
            "company": "TEST Co",
        }
        r = session.post(f"{API}/audit/lead", json=payload)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["ok"] is True
        assert "lead_id" in body
        # email degraded
        assert body["email_status"]["sent"] is False
        assert "RESEND_API_KEY" in body["email_status"].get("reason", "")
        # verify lead listed in admin
        admin = session.get(f"{API}/admin/leads")
        assert admin.status_code == 200
        leads = admin.json()["leads"]
        assert any(l["email"] == "TEST_lead@example.com" and l["audit_id"] == audit_id for l in leads)

    def test_lead_unknown_audit_404(self, session):
        r = session.post(f"{API}/audit/lead", json={
            "audit_id": "non-existent-audit-id-zz",
            "email": "TEST_x@example.com",
        })
        assert r.status_code == 404
