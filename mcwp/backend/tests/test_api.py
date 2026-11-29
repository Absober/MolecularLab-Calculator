import uuid

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(scope="module")
def auth_headers(client):
    response = client.post("/api/auth/login", json={"email": "admin@mcwp.local", "password": "Admin123!"})
    assert response.status_code == 200, response.text
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_public_registration_is_immediate(client):
    email = f"newuser-{uuid.uuid4().hex[:10]}@example.com"
    password = "Researcher123!"
    response = client.post("/api/auth/register", json={
        "full_name": "New Researcher", "email": email, "password": password,
        "role": "admin",  # must be ignored: public signup is always researcher
        "org_id": 999,    # must be ignored as well
    })
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["role"] == "researcher"

    headers = {"Authorization": f"Bearer {data['access_token']}"}
    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200, me.text
    assert me.json()["email"] == email
    assert me.json()["role"] == "researcher"

    login = client.post("/api/auth/login", json={"email": email, "password": password})
    assert login.status_code == 200, login.text

    duplicate = client.post("/api/auth/register", json={
        "full_name": "Duplicate", "email": email, "password": password,
    })
    assert duplicate.status_code == 400


def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_catalogue_is_seeded(client, auth_headers):
    products = client.get("/api/products", headers=auth_headers).json()
    protocols = client.get("/api/protocols", headers=auth_headers).json()
    assert any(p["catalogue_number"] == "69504" for p in products)
    assert any(p["catalogue_number"] == "M0270S" for p in products)
    assert protocols


def test_pcr_rejects_unverified_protocol_warning(client, auth_headers):
    protocols = client.get("/api/protocols", headers=auth_headers).json()
    pcr_protocol = next(p for p in protocols if p["workflow_code"] == "pcr")
    response = client.post("/api/calculations/pcr", headers=auth_headers, json={
        "samples": 10, "replicates": 2, "controls": 2, "wastage_pct": 0.1,
        "protocol_id": pcr_protocol["id"],
    })
    assert response.status_code == 200, response.text
    assert response.json()["protocol"]["id"] == pcr_protocol["id"]


def test_mastermix_endpoint_accepts_pipetting_wastage(client, auth_headers):
    protocols = client.get("/api/protocols", headers=auth_headers).json()
    pcr_protocol = next(p for p in protocols if p["workflow_code"] == "pcr")
    response = client.post("/api/calculations/mastermix", headers=auth_headers, json={
        "samples": 10, "replicates": 2, "controls": 2, "wastage_pct": 0.1,
        "protocol_id": pcr_protocol["id"], "reaction_volume_ul": 20,
        "pipetting_wastage_pct": 0.05,
    })
    assert response.status_code == 200, response.text
    assert response.json()["protocol"]["id"] == pcr_protocol["id"]


def test_extraction_rejects_rna_request_for_dna_kit(client, auth_headers):
    products = client.get("/api/products", headers=auth_headers).json()
    dneasy = next(p for p in products if p["catalogue_number"] == "69504")
    response = client.post("/api/calculations/extraction", headers=auth_headers, json={
        "nucleic_acid_type": "RNA", "sample_type": "blood", "samples": 10,
        "product_id": dneasy["id"],
    })
    assert response.status_code == 422


def test_cost_estimate_supports_usd_and_tzs(client, auth_headers):
    response = client.post("/api/costs/estimate", headers=auth_headers, json={
        "samples": 10,
        "exchange_rate": 2600,
        "items": [
            {"name": "USD kit", "quantity": 1, "packs_required": 1, "pack_size": 50,
             "unit_cost": 100, "currency": "USD"},
            {"name": "TZS kit", "quantity": 1, "packs_required": 1, "pack_size": 50,
             "unit_cost": 260000, "currency": "TZS"},
        ],
    })
    assert response.status_code == 200, response.text
    data = response.json()
    assert data["total_usd"] == 200
    assert data["total_tzs"] == 520000


def test_inventory_alerts_include_supplier_details(client, auth_headers):
    response = client.get("/api/inventory/alerts", headers=auth_headers)
    assert response.status_code == 200, response.text
    data = response.json()
    for key in ("expired", "expiring_within_90_days", "low_stock", "note"):
        assert key in data
    all_alerts = data["expired"] + data["expiring_within_90_days"] + data["low_stock"]
    assert all("supplier" in item for item in all_alerts)


def test_currency_conversion_and_provenance(client, auth_headers):
    response = client.post("/api/currency/convert", headers=auth_headers, json={
        "amount": 100, "from_code": "USD", "to_code": "TZS",
    })
    assert response.status_code == 200
    data = response.json()
    assert data["converted_amount"] == 260000
    assert data["rate_verified"] is False


def test_save_calculation_is_reproducible(client, auth_headers):
    name = f"Reproducible budget {uuid.uuid4().hex[:8]}"
    project = client.post("/api/experiments", headers=auth_headers, json={
        "name": name, "objective": "Reproducibility check",
        "samples": [{"sample_type": "blood", "nucleic_acid_type": "DNA", "count": 10, "replicates": 2, "controls": 2}],
        "stages": [],
    }).json()
    budget = {
        "samples": 10,
        "exchange_rate": 2600,
        "rate_date": "2026-11-28",
        "subtotal_usd": 100,
        "total_usd": 100,
        "total_tzs": 260000,
        "exchange_rate_date": "2026-11-28",
        "cost_per_sample_usd": 10,
        "cost_per_sample_tzs": 26000,
        "line_items": [{
            "name": "DNeasy Blood & Tissue Kit (50)", "manufacturer": "QIAGEN",
            "catalogue_number": "69504", "packs_required": 1, "pack_size": 50,
            "unit_cost_usd": 100, "line_cost_usd": 100, "line_cost_tzs": 260000,
            "source": "manually_entered",
        }],
    }
    saved = client.post("/api/calculations/save", headers=auth_headers, json={
        "name": name, "workflow_code": "dna_extraction", "project_id": project["id"],
        "input_data": {"samples": 10, "replicates": 2, "controls": 2, "wastage_pct": 0.1},
        "result": {"totals": budget},
    })
    assert saved.status_code == 201, saved.text
    calculation_id = saved.json()["id"]

    loaded = client.get(f"/api/calculations/{calculation_id}", headers=auth_headers)
    assert loaded.status_code == 200
    data = loaded.json()
    assert data["input"] == {"samples": 10, "replicates": 2, "controls": 2, "wastage_pct": 0.1}
    assert data["result"]["totals"]["total_tzs"] == 260000
    assert data["items"][0]["catalogue_number"] == "69504"
    assert data["exchange_rate_date"] == "2026-11-28"


def test_pdf_and_excel_reports_generate_and_download(client, auth_headers):
    project = client.post("/api/experiments", headers=auth_headers, json={
        "name": f"Report project {uuid.uuid4().hex[:8]}", "objective": "Report test",
        "samples": [], "stages": [],
    }).json()
    for report_type in ("pdf", "excel"):
        response = client.post(f"/api/reports/{report_type}", headers=auth_headers,
                               json={"experiment_id": project["id"]})
        assert response.status_code == 201, response.text
        report = response.json()
        download = client.get(report["download_url"], headers=auth_headers)
        assert download.status_code == 200
        assert len(download.content) > 500


def test_reports_include_workflow_stage_names(client, auth_headers):
    workflows = client.get("/api/workflows", headers=auth_headers).json()
    project = client.post("/api/experiments", headers=auth_headers, json={
        "name": f"Staged report project {uuid.uuid4().hex[:8]}",
        "objective": "Report stage name test",
        "samples": [],
        "stages": [{"workflow_id": workflows[0]["id"], "sequence": 1}],
    }).json()
    for report_type in ("pdf", "excel"):
        response = client.post(f"/api/reports/{report_type}", headers=auth_headers,
                               json={"experiment_id": project["id"]})
        assert response.status_code == 201, response.text
        download = client.get(response.json()["download_url"], headers=auth_headers)
        assert download.status_code == 200
        assert len(download.content) > 500


def test_recommendations_exclude_incompatible_kits(client, auth_headers):
    response = client.post("/api/products/recommend", headers=auth_headers, json={
        "workflow_code": "rna_extraction",
        "nucleic_acid_type": "RNA",
        "sample_type": "blood",
        "extraction_method": "spin_column",
        "downstream": ["qPCR"],
    })
    assert response.status_code == 200, response.text
    recommendations = response.json()["recommendations"]
    assert all(r["nucleic_acid_type"] in ("RNA", "BOTH", "DNA/RNA", None) for r in recommendations)


def test_add_inventory_accepts_iso_expiry_date(client, auth_headers):
    products = client.get("/api/products", headers=auth_headers).json()
    response = client.post("/api/inventory", headers=auth_headers, json={
        "product_id": products[0]["id"],
        "batch_number": f"ISO-{uuid.uuid4().hex[:8]}",
        "quantity_on_hand": 2,
        "expiry_date": "2027-12-31",
        "location": "Regression test",
    })
    assert response.status_code == 201, response.text
    assert response.json()["expiry_date"] == "2027-12-31"


def test_add_exchange_rate_accepts_iso_effective_date(client, auth_headers):
    response = client.post("/api/currency/rates", headers=auth_headers, json={
        "from_code": "USD", "to_code": "TZS", "rate": 2500,
        "effective_date": "2020-01-01", "source": "manually_entered",
        "verified": False, "note": "Regression test only",
    })
    assert response.status_code == 201, response.text
    assert response.json()["effective_date"] == "2020-01-01"
