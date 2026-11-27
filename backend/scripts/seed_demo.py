"""Create a demo organization with realistic data by driving the real API + conversation engine.
Usage: python -m scripts.seed_demo        (uses DATABASE_URL; run `alembic upgrade head` first)
Login afterwards: demo@voxdesk.pk / Demo@12345"""
import random, sys
from datetime import datetime, timedelta, timezone
from fastapi.testclient import TestClient
from sqlalchemy import select
from app.core.db import SessionLocal, Base, engine
from app.main import app
from app.models import Call, User

EMAIL, PW = "demo@voxdesk.pk", "Demo@12345"
random.seed(7)

PRODUCTS = [
    ("Cooling", "Aurora Inverter AC 1.5 Ton", 124999, 14, "in_stock", "Energy-saving inverter air conditioner for bedrooms up to 180 sq ft.", ["Up to 60% electricity saving", "WiFi control", "Anti-rust coating"]),
    ("Cooling", "Aurora Inverter AC 2 Ton", 159999, 3, "low_stock", "Inverter air conditioner for large lounges.", ["Up to 60% electricity saving", "Turbo cooling", "WiFi control"]),
    ("Cooling", "Breeze Pedestal Fan", 18500, 0, "out_of_stock", "Quiet pedestal fan with remote control.", ["Remote control", "3 speed settings"]),
    ("Kitchen", "Chef Series Microwave Oven", 36500, 22, "in_stock", "28 litre grill microwave oven.", ["Grill function", "Auto cook menus"]),
    ("Kitchen", "FrostLine Refrigerator 14 cu ft", 112000, 9, "in_stock", "No-frost double door refrigerator.", ["No-frost", "Inverter compressor", "Cool pack"]),
    ("Laundry", "SpinMate Washing Machine 10kg", 78900, 6, "in_stock", "Fully automatic top load washing machine.", ["10 kg capacity", "Quick wash", "Steel drum"]),
    ("Water", "PureFlow Water Dispenser", 41500, 0, "preorder", "Hot and cold water dispenser with storage cabinet.", ["Hot and cold", "Child lock"]),
    ("Water", "PureFlow RO Filter 7 Stage", 28900, 31, "in_stock", "Under-sink reverse osmosis filter.", ["7 stage filtration", "Mineral cartridge"]),
]
POLICY = b"""Warranty Policy

All air conditioners carry a 3 year compressor warranty and a 1 year parts warranty. Refrigerators carry a 2 year warranty. Washing machines carry a 2 year warranty on the motor.

Delivery

We deliver free of charge in Karachi, Lahore and Islamabad within 3 working days. Delivery to other cities takes 5 to 7 working days. Installation is charged separately at 2500 rupees.

Returns and Refunds

Unopened items can be returned within 7 days of delivery. Refunds are processed in 5 working days to the original payment method.

Payment Options

We accept cash on delivery, bank transfer, and credit card installments through partner banks for 6, 12 and 24 months.

Showroom Hours

Our showrooms are open daily from 10am to 9pm. Support lines are open from 9am to 6pm Monday to Saturday."""
NAMES = ["Ahmed Raza", "Sana Iqbal", "Bilal Hussain", "Hira Fatima", "Usman Tariq", "Maryam Aslam", "Faisal Mehmood", "Noor Jahan", "Kamran Ali", "Rabia Khan",
         "Danish Siddiqui", "Iqra Batool", "Zeeshan Haider", "Amna Yousaf", "Hammad Sheikh", "Saba Karim"]
INBOUND_SCRIPTS = [
    ["What is the price of Aurora Inverter AC 1.5 Ton?", "Is it available?", "I want to buy it today, my name is {n} and my email is {e}"],
    ["What is the warranty on air conditioners?", "And how long does delivery take?", "Thanks, bye"],
    ["Aurora Inverter AC 2 Ton ki qeemat kya hai", "mujhe chahiye jaldi", "ji theek hai"],
    ["My refrigerator is not working properly, I need a refund", "It stopped cooling after two days"],
    ["Is the Breeze Pedestal Fan available?", "Okay thanks"],
    ["I would like to talk to a human please"],
    ["How much is the SpinMate Washing Machine 10kg?", "That is too expensive", "My budget is 60000 rupees"],
    ["Can I pay in installments?", "Thank you"],
    ["PureFlow Water Dispenser ki availability batayen", "shukriya"],
    ["Tell me about the Chef Series Microwave Oven", "How much is it?", "I want to order it, email me at {e}"],
]


def main():
    Base.metadata.create_all(engine)
    c = TestClient(app)
    r = c.post("/api/v1/auth/login", json={"email": EMAIL, "password": PW})
    if r.status_code != 200:
        r = c.post("/api/v1/auth/register", json={"organization_name": "Noor Electronics", "full_name": "Demo Owner", "email": EMAIL, "password": PW})
    h = {"Authorization": f"Bearer {r.json()['access_token']}"}
    if c.get("/api/v1/products", headers=h).json()["total"]:
        print("Demo data already present."); return
    cats = {}
    for cat in sorted({p[0] for p in PRODUCTS}):
        cats[cat] = c.post("/api/v1/product-categories", headers=h, json={"name": cat}).json()["id"]
    pids = []
    for cat, name, price, stock, av, desc, feats in PRODUCTS:
        pids.append(c.post("/api/v1/products", headers=h, json={"name": name, "category_id": cats[cat], "price": price, "stock_quantity": stock,
                          "availability": av, "description": desc, "features": feats}).json()["id"])
    for n, ph in (("Bilal Ahmed", "+923001112221"), ("Farah Naeem", "+923001112222"), ("Salman Butt", "+923001112223")):
        c.post("/api/v1/sales-reps", headers=h, json={"full_name": n, "phone": ph, "languages": ["en", "ur"]})
    agents = c.get("/api/v1/agents", headers=h).json()["items"]
    sara = agents[0]
    c.patch(f"/api/v1/agents/{sara['id']}", headers=h, json={"name": "Sara", "role": "hybrid", "business_name": "Noor Electronics",
            "objectives": "Help callers with products, warranty and delivery. Qualify buying interest and capture name and email."})
    ali = c.post("/api/v1/agents", headers=h, json={"name": "Ali", "role": "sales", "business_name": "Noor Electronics", "allow_inbound": False,
                 "objectives": "Introduce summer offers, qualify interest, schedule follow-ups."}).json()
    c.post("/api/v1/inbound-numbers", headers=h, json={"phone_number": "+922135000100", "label": "Karachi support line", "agent_id": sara["id"],
           "business_hours_start": 0, "business_hours_end": 24, "handoff_number": "+923001112221"})
    c.post("/api/v1/kb/documents", headers=h, files={"file": ("noor-policies.txt", POLICY, "text/plain")})
    cust_ids = []
    for i, n in enumerate(NAMES[:8]):
        cust_ids.append(c.post("/api/v1/customers", headers=h, json={"full_name": n, "phone": f"0300{1000000 + i * 137}", "city": random.choice(["Karachi", "Lahore", "Islamabad"]),
                        "language": random.choice(["en", "ur"]), "consent_status": "granted", "email": n.split()[0].lower() + "@example.com"}).json()["id"])
    lead_ids = []
    for i, n in enumerate(NAMES):
        lead_ids.append(c.post("/api/v1/leads", headers=h, json={"full_name": n, "phone": f"0321{2000000 + i * 211}", "source": random.choice(["website", "facebook ads", "referral", "import"]),
                        "interest": random.choice(["AC", "Refrigerator", "Washing machine", "Water filter"]), "consent_status": "granted"}).json()["id"])
    camp = c.post("/api/v1/campaigns", headers=h, json={"name": "Summer AC Offer", "agent_id": ali["id"], "product_ids": pids[:2], "language": "en",
                  "objective": "Promote inverter ACs and qualify interest", "enforce_calling_hours": False}).json()
    c.post(f"/api/v1/campaigns/{camp['id']}/leads", headers=h, json={"lead_ids": lead_ids[:12]})
    c.post(f"/api/v1/campaigns/{camp['id']}/start", headers=h)
    for persona in ["interested", "price_objection", "interested", "not_interested", "callback", "urdu_curious", "no_answer", "interested", "opt_out"]:
        c.post(f"/api/v1/campaigns/{camp['id']}/dispatch", headers=h, json={"limit": 1, "persona": persona})
    camp2 = c.post("/api/v1/campaigns", headers=h, json={"name": "Water Filter Follow-up", "agent_id": ali["id"], "product_ids": [pids[7]]}).json()
    c.post(f"/api/v1/campaigns/{camp2['id']}/leads", headers=h, json={"lead_ids": lead_ids[12:]})
    for k in range(18):
        s = INBOUND_SCRIPTS[k % len(INBOUND_SCRIPTS)]
        n = random.choice(NAMES)
        call = c.post("/api/v1/calls/simulate/inbound", headers=h, json={"to_number": "+922135000100", "from_number": f"0333{4000000 + k * 977}"}).json()["call"]
        for line in s:
            r = c.post(f"/api/v1/calls/{call['id']}/turn", headers=h, json={"text": line.format(n=n, e=n.split()[0].lower() + "@mail.pk")})
            if r.status_code != 200 or r.json()["end_call"]:
                break
        c.post(f"/api/v1/calls/{call['id']}/end", headers=h, json={})
    with SessionLocal() as db:  # spread calls across the last 14 days so charts show a real time series
        calls = list(db.scalars(select(Call).order_by(Call.id)))
        for i, call in enumerate(calls):
            call.started_at = datetime.now(timezone.utc) - timedelta(days=random.randint(0, 13), hours=random.randint(0, 8))
            if call.duration_seconds == 0:
                call.duration_seconds = random.randint(35, 210)
        db.commit()
    print(f"Seeded demo org. Login: {EMAIL} / {PW}")


if __name__ == "__main__":
    sys.exit(main())
