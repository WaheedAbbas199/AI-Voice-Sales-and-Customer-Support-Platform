def _lead(client, h, name, phone, **kw):
    r = client.post("/api/v1/leads", headers=h, json={"full_name": name, "phone": phone, **kw})
    assert r.status_code == 201, r.text
    return r.json()


def _campaign(client, s, lead_ids, **kw):
    h = s["h"]
    c = client.post("/api/v1/campaigns", headers=h, json={"name": "AC Summer Push", "agent_id": s["agent"]["id"],
                    "product_ids": [s["p1"]["id"]], "enforce_calling_hours": False, **kw}).json()
    assert client.post(f"/api/v1/campaigns/{c['id']}/leads", headers=h, json={"lead_ids": lead_ids}).json()["added"] == len(lead_ids)
    return c


def test_manual_outbound_call_flow(client, seeded):
    h = seeded["h"]
    lead = _lead(client, h, "Imran Qureshi", "03001230001")
    r = client.post("/api/v1/calls/simulate/outbound", headers=h, json={"lead_id": lead["id"], "ignore_calling_hours": True}).json()
    assert "AI assistant" in r["greeting"] and "Imran" in r["greeting"] and r["simulation"] is True
    cid = r["call"]["id"]
    t = client.post(f"/api/v1/calls/{cid}/turn", headers=h, json={"text": "How much is Aurora Inverter AC?"}).json()
    assert "125,000" in t["reply"]
    client.post(f"/api/v1/calls/{cid}/turn", headers=h, json={"text": "I want to buy Aurora Inverter AC, my name is Imran Qureshi, imran@example.com"})
    end = client.post(f"/api/v1/calls/{cid}/end", headers=h, json={}).json()
    assert end["lead_class"] in ("hot", "warm")
    lead2 = client.get(f"/api/v1/leads/{lead['id']}", headers=h).json()
    assert lead2["status"] == end["lead_class"] and lead2["score"] > 0 and lead2["email"] == "imran@example.com"
    assert client.get("/api/v1/followups", headers=h).json()["total"] >= 1


def test_calling_hours_enforced_for_real_campaigns(client, seeded):
    h = seeded["h"]
    client.patch("/api/v1/organization", headers=h, json={"calling_start": 3, "calling_end": 4})  # window almost always closed
    from datetime import datetime, timezone
    from zoneinfo import ZoneInfo
    if 3 <= datetime.now(timezone.utc).astimezone(ZoneInfo("Asia/Karachi")).hour < 4:
        client.patch("/api/v1/organization", headers=h, json={"calling_start": 5, "calling_end": 6})
    lead = _lead(client, h, "Late Night", "03001230002")
    r = client.post("/api/v1/calls/simulate/outbound", headers=h, json={"lead_id": lead["id"]})
    assert r.status_code == 409 and r.json()["detail"]["reason"] == "outside_calling_hours"


def test_suppressed_and_denied_leads_never_called(client, seeded):
    h = seeded["h"]
    a = _lead(client, h, "Suppressed", "03001230003")
    b = _lead(client, h, "Denied", "03001230004", consent_status="denied")
    ok = _lead(client, h, "Fine", "03001230005")
    client.post("/api/v1/suppression", headers=h, json={"phone": "03001230003"})
    for l, reason in ((a, "suppressed"), (b, "consent_denied")):
        r = client.post("/api/v1/calls/simulate/outbound", headers=h, json={"lead_id": l["id"], "ignore_calling_hours": True})
        assert r.status_code == 409 and r.json()["detail"]["reason"] == reason
    assert client.post("/api/v1/calls/simulate/outbound", headers=h, json={"lead_id": ok["id"], "ignore_calling_hours": True}).status_code == 201


def test_campaign_lifecycle_and_state_machine(client, seeded):
    h = seeded["h"]
    l = _lead(client, h, "A", "03001230010")
    c = _campaign(client, seeded, [l["id"]])
    cid = c["id"]
    assert client.post(f"/api/v1/campaigns/{cid}/pause", headers=h).status_code == 409   # draft can't pause
    assert client.post(f"/api/v1/campaigns/{cid}/dispatch", headers=h, json={}).status_code == 409  # not started
    assert client.post(f"/api/v1/campaigns/{cid}/start", headers=h).json()["status"] == "running"
    assert client.post(f"/api/v1/campaigns/{cid}/pause", headers=h).json()["status"] == "paused"
    assert client.post(f"/api/v1/campaigns/{cid}/resume", headers=h).json()["status"] == "running"
    assert client.post(f"/api/v1/campaigns/{cid}/stop", headers=h).json()["status"] == "stopped"
    dup = client.post(f"/api/v1/campaigns/{cid}/duplicate", headers=h).json()
    assert dup["status"] == "draft" and dup["name"].endswith("(copy)")


def test_cannot_start_without_leads_or_agent(client, seeded):
    h = seeded["h"]
    c = client.post("/api/v1/campaigns", headers=h, json={"name": "Empty"}).json()
    assert client.post(f"/api/v1/campaigns/{c['id']}/start", headers=h).status_code == 422


def test_dispatch_runs_personas_and_reports_progress(client, seeded):
    h = seeded["h"]
    ids = []
    for i, persona_phone in enumerate(["03001230021", "03001230022", "03001230023", "03001230024"]):
        ids.append(_lead(client, h, f"Lead {i}", persona_phone)["id"])
    c = _campaign(client, seeded, ids)
    client.post(f"/api/v1/campaigns/{c['id']}/start", headers=h)
    out = []
    for persona in ["interested", "not_interested", "opt_out", "callback"]:
        out += client.post(f"/api/v1/campaigns/{c['id']}/dispatch", headers=h, json={"limit": 1, "persona": persona}).json()["results"]
    by = {o["persona"]: o for o in out}
    assert by["interested"]["lead_class"] in ("hot", "warm")
    assert by["not_interested"]["lead_class"] == "not_interested"
    assert by["opt_out"]["outcome"] == "opt_out"
    assert by["callback"]["outcome"] == "callback_requested"
    prog = client.get(f"/api/v1/campaigns/{c['id']}/progress", headers=h).json()
    assert prog["percent_complete"] == 100 and prog["campaign"]["status"] == "completed"
    assert client.get("/api/v1/suppression", headers=h).json()["total"] == 1
    calls = client.get(f"/api/v1/calls?campaign_id={c['id']}&direction=outbound", headers=h).json()
    assert calls["total"] == 4 and all(x["is_simulation"] for x in calls["items"])


def test_no_answer_retries_then_gives_up_and_no_duplicate_calls(client, seeded):
    h = seeded["h"]
    l = _lead(client, h, "Ghost", "03001230030")
    c = _campaign(client, seeded, [l["id"]], max_retries=1, retry_interval_minutes=0)
    client.post(f"/api/v1/campaigns/{c['id']}/start", headers=h)
    r1 = client.post(f"/api/v1/campaigns/{c['id']}/dispatch", headers=h, json={"persona": "no_answer"}).json()
    assert r1["results"][0]["status"] == "no_answer"
    assert client.get(f"/api/v1/campaigns/{c['id']}/leads", headers=h).json()["items"][0]["status"] == "retry"
    client.post(f"/api/v1/campaigns/{c['id']}/dispatch", headers=h, json={"persona": "no_answer"})
    final = client.get(f"/api/v1/campaigns/{c['id']}/leads", headers=h).json()["items"][0]
    assert final["status"] == "failed" and final["attempts"] == 2


def test_dispatch_skips_suppressed_leads_inside_campaign(client, seeded):
    h = seeded["h"]
    l = _lead(client, h, "Blocked", "03001230040")
    c = _campaign(client, seeded, [l["id"]])
    client.post("/api/v1/suppression", headers=h, json={"phone": "03001230040"})
    client.post(f"/api/v1/campaigns/{c['id']}/start", headers=h)
    out = client.post(f"/api/v1/campaigns/{c['id']}/dispatch", headers=h, json={}).json()
    assert out["results"][0]["status"] == "skipped" and out["results"][0]["reason"] == "suppressed"
    assert client.get("/api/v1/calls", headers=h).json()["total"] == 0


def test_campaign_rejects_foreign_product(client, seeded):
    from .conftest import register
    h2, _ = register(client, org="Rival", email="r@rival.pk")
    p = client.post("/api/v1/products", headers=h2, json={"name": "Rival Product"}).json()
    r = client.post("/api/v1/campaigns", headers=seeded["h"], json={"name": "X", "product_ids": [p["id"]]})
    assert r.status_code == 422
