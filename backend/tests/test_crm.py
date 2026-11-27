import io


def test_customer_crud_and_phone_normalization(client, auth):
    c = client.post("/api/v1/customers", headers=auth, json={"full_name": "Ali Raza", "phone": "0300-1234567", "language": "ur"}).json()
    assert c["phone"] == "+923001234567"
    client.patch(f"/api/v1/customers/{c['id']}", headers=auth, json={"city": "Lahore"})
    got = client.get("/api/v1/customers?q=Ali", headers=auth).json()
    assert got["total"] == 1 and got["items"][0]["city"] == "Lahore"
    assert client.delete(f"/api/v1/customers/{c['id']}", headers=auth).status_code == 204


def test_validation_rejects_unknown_fields_and_bad_types(client, auth):
    assert client.post("/api/v1/customers", headers=auth, json={"full_name": "A", "org_id": 99}).status_code == 422
    assert client.post("/api/v1/products", headers=auth, json={"name": "P", "price": "abc"}).status_code == 422


def test_duplicate_lead_phone_conflict(client, auth):
    body = {"full_name": "L1", "phone": "03001112233"}
    assert client.post("/api/v1/leads", headers=auth, json=body).status_code == 201
    assert client.post("/api/v1/leads", headers=auth, json=body).status_code == 409


def test_lead_csv_import_dedup_and_invalid(client, auth):
    csv = "name,phone,email\nAsad,03001110001,a@x.pk\nBina,03001110002,\nAsad Again,03001110001,\nBad,123,\n"
    r = client.post("/api/v1/leads/import", headers=auth, files={"file": ("leads.csv", csv.encode(), "text/csv")}).json()
    assert r["created"] == 2 and r["duplicates"] == 1 and len(r["invalid"]) == 1
    assert client.post("/api/v1/leads/import", headers=auth, files={"file": ("x.pdf", b"x", "application/pdf")}).status_code == 415


def test_lead_xlsx_import(client, auth):
    from openpyxl import Workbook
    wb = Workbook(); ws = wb.active
    ws.append(["Name", "Mobile"]); ws.append(["Sana", "03005550001"])
    buf = io.BytesIO(); wb.save(buf)
    r = client.post("/api/v1/leads/import", headers=auth, files={"file": ("l.xlsx", buf.getvalue(), "application/vnd.ms-excel")}).json()
    assert r["created"] == 1


def test_product_source_of_truth_fields(client, auth):
    p = client.post("/api/v1/products", headers=auth, json={"name": "Widget", "price": 99.5, "stock_quantity": 3, "availability": "low_stock",
                                                             "features": ["a", "b"], "faqs": [{"q": "x", "a": "y"}]}).json()
    assert p["price"] == 99.5 and p["features"] == ["a", "b"]
    assert client.get("/api/v1/products?availability=low_stock", headers=auth).json()["total"] == 1
