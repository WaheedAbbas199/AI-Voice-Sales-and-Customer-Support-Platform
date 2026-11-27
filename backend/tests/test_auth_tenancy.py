from .conftest import register


def test_register_login_me(client):
    h, data = register(client)
    assert data["user"]["role"] == "owner"
    r = client.post("/api/v1/auth/login", json={"email": "owner@noor.pk", "password": "StrongPass123"})
    assert r.status_code == 200
    me = client.get("/api/v1/auth/me", headers=h).json()
    assert me["organization"]["name"] == "Noor Electronics"


def test_bad_login_and_duplicate_email(client):
    register(client)
    assert client.post("/api/v1/auth/login", json={"email": "owner@noor.pk", "password": "wrong-pass-1"}).status_code == 401
    r = client.post("/api/v1/auth/register", json={"organization_name": "X Org", "full_name": "Dup", "email": "owner@noor.pk", "password": "StrongPass123"})
    assert r.status_code == 409


def test_requires_auth(client):
    assert client.get("/api/v1/customers").status_code == 401
    assert client.get("/api/v1/customers", headers={"Authorization": "Bearer junk"}).status_code == 401


def test_refresh_token_cannot_be_used_as_access(client):
    _, data = register(client)
    r = client.get("/api/v1/customers", headers={"Authorization": f"Bearer {data['refresh_token']}"})
    assert r.status_code == 401
    assert client.post("/api/v1/auth/refresh", json={"refresh_token": data["refresh_token"]}).status_code == 200


def test_tenant_isolation(client):
    h1, _ = register(client)
    h2, _ = register(client, org="Other Co", email="b@other.pk")
    c = client.post("/api/v1/customers", headers=h1, json={"full_name": "Secret Customer", "phone": "03001234567"}).json()
    assert client.get(f"/api/v1/customers/{c['id']}", headers=h2).status_code == 404
    assert client.patch(f"/api/v1/customers/{c['id']}", headers=h2, json={"full_name": "Hacked"}).status_code == 404
    assert client.delete(f"/api/v1/customers/{c['id']}", headers=h2).status_code == 404
    assert client.get("/api/v1/customers", headers=h2).json()["total"] == 0
    # cross-tenant foreign key reference is rejected
    r = client.post("/api/v1/leads", headers=h2, json={"full_name": "L", "phone": "03111111111", "customer_id": c["id"]})
    assert r.status_code == 422


def test_rbac(client):
    h, _ = register(client)
    r = client.post("/api/v1/users", headers=h, json={"email": "view@noor.pk", "full_name": "Viewer", "password": "StrongPass123", "role": "viewer"})
    assert r.status_code == 201
    tok = client.post("/api/v1/auth/login", json={"email": "view@noor.pk", "password": "StrongPass123"}).json()["access_token"]
    vh = {"Authorization": f"Bearer {tok}"}
    assert client.get("/api/v1/customers", headers=vh).status_code == 200
    assert client.post("/api/v1/customers", headers=vh, json={"full_name": "X"}).status_code == 403
    assert client.get("/api/v1/audit-logs", headers=vh).status_code == 403
    assert client.get("/api/v1/users", headers=vh).status_code == 403


def test_provider_secret_never_returned(client, auth):
    r = client.put("/api/v1/providers/telephony", headers=auth, json={"provider": "twilio", "secret": "super-secret-token", "settings": {"sid": "AC123"}})
    assert r.status_code == 200 and "super-secret-token" not in r.text
    assert "super-secret-token" not in client.get("/api/v1/providers", headers=auth).text
    assert client.get("/api/v1/providers", headers=auth).json()["items"][0]["has_secret"] is True


def test_audit_log_records_writes(client, auth):
    client.post("/api/v1/customers", headers=auth, json={"full_name": "A"})
    logs = client.get("/api/v1/audit-logs", headers=auth).json()["items"]
    assert any(l["action"] == "customers.create" for l in logs)


def test_alembic_upgrade_and_downgrade(tmp_path):
    import subprocess, sqlite3, sys, os
    db = tmp_path / "m.db"
    base = [sys.executable, "-m", "alembic", "-x", f"url=sqlite:///{db}"]
    env = {**os.environ, "SECRET_KEY": "x" * 40}
    assert subprocess.run(base + ["upgrade", "head"], capture_output=True, env=env).returncode == 0
    tables = {r[0] for r in sqlite3.connect(db).execute("select name from sqlite_master where type='table'")}
    assert {"organizations", "calls", "products", "document_chunks", "audit_logs"} <= tables
    assert subprocess.run(base + ["downgrade", "base"], capture_output=True, env=env).returncode == 0


def test_production_refuses_default_secret(monkeypatch):
    import pytest
    from app.core.config import get_settings
    from app.main import create_app
    monkeypatch.setenv("ENV", "production"); monkeypatch.setenv("SECRET_KEY", "change-me-in-production-please-use-32+chars"); get_settings.cache_clear()
    try:
        with pytest.raises(RuntimeError):
            create_app()
    finally:
        monkeypatch.undo(); get_settings.cache_clear()
