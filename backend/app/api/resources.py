"""Declarative CRUD resources for the CRM."""
from fastapi import APIRouter
from ..models import (Activity, AIAgent, Customer, FollowUp, Inquiry, InboundNumber, Lead, Product, ProductCategory,
                      SalesRep, SupportCase, SuppressionEntry)
from ..services.compliance import normalize_phone
from .crud import crud_router


def _phone(db, user, data, obj):
    if data.get("phone"):
        data["phone"] = normalize_phone(data["phone"])
    if data.get("language") and data["language"] not in ("en", "ur", "mixed"):
        data["language"] = "en"


def _customer_after(db, user, obj):
    from ..models import Activity
    db.add(Activity(org_id=obj.org_id, customer_id=obj.id, type="note", title="Customer created", created_by=user.email))


def _inbound_before(db, user, data, obj):
    if data.get("phone_number"):
        data["phone_number"] = normalize_phone(data["phone_number"])


router = APIRouter()
router.include_router(crud_router(Customer, "customers", "Customer",
    ["full_name", "phone", "email", "company", "city", "language", "consent_status", "do_not_call", "notes", "extra_phones"],
    required=["full_name"], search=["full_name", "phone", "email", "company"], filters=["consent_status", "language"],
    before_save=_phone, after_create=_customer_after))
router.include_router(crud_router(Lead, "leads", "Lead",
    ["full_name", "phone", "email", "source", "status", "score", "interest", "assigned_rep_id", "customer_id", "consent_status", "language"],
    required=["full_name", "phone"], search=["full_name", "phone", "email", "interest"], filters=["status", "source", "assigned_rep_id"],
    before_save=_phone))
router.include_router(crud_router(ProductCategory, "product-categories", "Product category", ["name", "description"],
    required=["name"], search=["name"]))
router.include_router(crud_router(Product, "products", "Product",
    ["name", "sku", "description", "category_id", "price", "currency", "stock_quantity", "availability", "features", "specifications", "faqs", "active"],
    required=["name"], search=["name", "sku", "description"], filters=["category_id", "availability"], write="manager"))
router.include_router(crud_router(SalesRep, "sales-reps", "Sales representative",
    ["full_name", "phone", "email", "available", "languages"], required=["full_name"], search=["full_name", "email"], write="manager"))
router.include_router(crud_router(FollowUp, "followups", "Follow-up",
    ["customer_id", "lead_id", "call_id", "assigned_rep_id", "title", "notes", "due_at", "status", "channel"],
    required=["title"], search=["title"], filters=["status", "lead_id", "customer_id"], order_desc=False))
router.include_router(crud_router(Activity, "activities", "Activity",
    ["customer_id", "lead_id", "call_id", "type", "title", "body"], required=["title", "type"], search=["title", "body"],
    filters=["customer_id", "lead_id", "type"], delete="admin"))
router.include_router(crud_router(Inquiry, "inquiries", "Inquiry",
    ["customer_id", "call_id", "product_id", "subject", "details", "status"], required=["subject"], search=["subject", "details"], filters=["status"]))
router.include_router(crud_router(SupportCase, "support-cases", "Support case",
    ["customer_id", "call_id", "subject", "details", "priority", "status", "assigned_rep_id"], required=["subject"],
    search=["subject", "details"], filters=["status", "priority"]))
router.include_router(crud_router(AIAgent, "agents", "AI agent",
    ["name", "role", "business_name", "tone", "language", "voice", "greeting", "system_instructions", "objectives",
     "qualification_questions", "objection_handling", "escalation_rules", "max_duration_seconds", "allowed_tools",
     "allow_inbound", "allow_outbound", "active"], required=["name"], search=["name"], write="manager"))
router.include_router(crud_router(InboundNumber, "inbound-numbers", "Inbound number",
    ["phone_number", "label", "agent_id", "enabled", "greeting", "languages", "business_hours_start", "business_hours_end",
     "after_hours_message", "handoff_enabled", "handoff_number", "fallback_message", "max_duration_seconds"],
    required=["phone_number"], search=["phone_number", "label"], write="admin", delete="admin", before_save=_inbound_before))
router.include_router(crud_router(SuppressionEntry, "suppression", "Suppression entry", ["phone", "reason"], required=["phone"],
    search=["phone"], write="manager", before_save=_phone))
