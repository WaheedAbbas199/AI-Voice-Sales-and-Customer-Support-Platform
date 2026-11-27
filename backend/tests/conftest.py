import os
os.environ["DATABASE_URL"] = "sqlite:///:memory:"
os.environ["SECRET_KEY"] = "test-secret-key-that-is-long-enough-123456"
os.environ["RATE_LIMIT_AUTH_PER_MINUTE"] = "1000"
import pytest
from fastapi.testclient import TestClient
from app.core import db as dbmod
from app.core.config import get_settings
get_settings.cache_clear()
from app.core.db import Base
from app.core.security import limiter
from app.main import app


@pytest.fixture(autouse=True)
def fresh_db():
    Base.metadata.drop_all(dbmod.engine)
    Base.metadata.create_all(dbmod.engine)
    limiter.reset()
    yield


@pytest.fixture
def client():
    return TestClient(app)


def register(client, org="Noor Electronics", email="owner@noor.pk", name="Owner One"):
    r = client.post("/api/v1/auth/register", json={"organization_name": org, "full_name": name, "email": email, "password": "StrongPass123"})
    assert r.status_code == 201, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}, r.json()


@pytest.fixture
def auth(client):
    return register(client)[0]


@pytest.fixture
def seeded(client, auth):
    """Org with products, an inbound number, an agent, a rep and a KB document."""
    h = auth
    cat = client.post("/api/v1/product-categories", json={"name": "Cooling"}, headers=h).json()
    p1 = client.post("/api/v1/products", headers=h, json={"name": "Aurora Inverter AC", "category_id": cat["id"], "price": 125000,
        "stock_quantity": 12, "availability": "in_stock", "description": "1.5 ton inverter air conditioner for bedrooms.",
        "features": ["60% electricity saving", "WiFi control"]}).json()
    p2 = client.post("/api/v1/products", headers=h, json={"name": "Breeze Pedestal Fan", "category_id": cat["id"], "price": 18500,
        "stock_quantity": 0, "availability": "out_of_stock", "description": "Quiet pedestal fan with remote.", "features": ["Remote control"]}).json()
    client.post("/api/v1/sales-reps", headers=h, json={"full_name": "Bilal Ahmed", "phone": "+923001112222"})
    agents = client.get("/api/v1/agents", headers=h).json()["items"]
    num = client.post("/api/v1/inbound-numbers", headers=h, json={"phone_number": "+922111000111", "label": "Main line",
        "agent_id": agents[0]["id"], "business_hours_start": 0, "business_hours_end": 24, "handoff_number": "+923001112222"})
    assert num.status_code == 201, num.text
    doc = client.post("/api/v1/kb/documents", headers=h, files={"file": ("policy.txt", b"Warranty Policy\n\nAll air conditioners include a 3 year compressor warranty and 1 year parts warranty.\n\nDelivery\n\nFree delivery in Karachi within 3 working days. Installation is charged separately.", "text/plain")})
    assert doc.status_code == 201, doc.text
    return {"h": h, "p1": p1, "p2": p2, "agent": agents[0], "number": "+922111000111"}
