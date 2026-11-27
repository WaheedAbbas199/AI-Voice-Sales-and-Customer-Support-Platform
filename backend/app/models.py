"""All ORM models. Every business table carries org_id (tenant boundary)."""
from datetime import datetime, timezone
from sqlalchemy import (JSON, Boolean, DateTime, Float, ForeignKey, Index, Integer, String, Text,
                        UniqueConstraint)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .core.db import Base


def now():
    return datetime.now(timezone.utc)


class Stamped:
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now, onupdate=now)


def org_fk():
    return mapped_column(ForeignKey("organizations.id", ondelete="CASCADE"), index=True)


class Organization(Stamped, Base):
    __tablename__ = "organizations"
    name: Mapped[str] = mapped_column(String(160))
    slug: Mapped[str] = mapped_column(String(80), unique=True)
    timezone: Mapped[str] = mapped_column(String(60), default="Asia/Karachi")
    calling_start: Mapped[int] = mapped_column(Integer, default=9)
    calling_end: Mapped[int] = mapped_column(Integer, default=20)
    business_description: Mapped[str] = mapped_column(Text, default="")
    plan: Mapped[str] = mapped_column(String(30), default="trial")
    settings: Mapped[dict] = mapped_column(JSON, default=dict)


class User(Stamped, Base):
    __tablename__ = "users"
    org_id: Mapped[int] = org_fk()
    email: Mapped[str] = mapped_column(String(200), unique=True, index=True)
    full_name: Mapped[str] = mapped_column(String(160))
    password_hash: Mapped[str] = mapped_column(String(200))
    role: Mapped[str] = mapped_column(String(20), default="agent")  # owner|admin|manager|agent|viewer
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)


class Customer(Stamped, Base):
    __tablename__ = "customers"
    __table_args__ = (Index("ix_customer_org_phone", "org_id", "phone"),)
    org_id: Mapped[int] = org_fk()
    full_name: Mapped[str] = mapped_column(String(160))
    phone: Mapped[str] = mapped_column(String(32), default="")
    email: Mapped[str] = mapped_column(String(200), default="")
    company: Mapped[str] = mapped_column(String(160), default="")
    city: Mapped[str] = mapped_column(String(80), default="")
    language: Mapped[str] = mapped_column(String(10), default="en")  # en|ur|mixed
    consent_status: Mapped[str] = mapped_column(String(20), default="unknown")  # granted|denied|unknown
    do_not_call: Mapped[bool] = mapped_column(Boolean, default=False)
    notes: Mapped[str] = mapped_column(Text, default="")
    extra_phones: Mapped[list] = mapped_column(JSON, default=list)


class SalesRep(Stamped, Base):
    __tablename__ = "sales_reps"
    org_id: Mapped[int] = org_fk()
    full_name: Mapped[str] = mapped_column(String(160))
    phone: Mapped[str] = mapped_column(String(32), default="")
    email: Mapped[str] = mapped_column(String(200), default="")
    available: Mapped[bool] = mapped_column(Boolean, default=True)
    languages: Mapped[list] = mapped_column(JSON, default=list)


class Lead(Stamped, Base):
    __tablename__ = "leads"
    __table_args__ = (UniqueConstraint("org_id", "phone", name="uq_lead_org_phone"),)
    org_id: Mapped[int] = org_fk()
    customer_id: Mapped[int | None] = mapped_column(ForeignKey("customers.id", ondelete="SET NULL"), nullable=True)
    full_name: Mapped[str] = mapped_column(String(160))
    phone: Mapped[str] = mapped_column(String(32))
    email: Mapped[str] = mapped_column(String(200), default="")
    source: Mapped[str] = mapped_column(String(60), default="manual")
    status: Mapped[str] = mapped_column(String(20), default="new")  # new|contacted|qualified|hot|warm|cold|not_interested|invalid|won
    score: Mapped[int] = mapped_column(Integer, default=0)
    interest: Mapped[str] = mapped_column(String(200), default="")
    assigned_rep_id: Mapped[int | None] = mapped_column(ForeignKey("sales_reps.id", ondelete="SET NULL"), nullable=True)
    consent_status: Mapped[str] = mapped_column(String(20), default="unknown")
    language: Mapped[str] = mapped_column(String(10), default="en")
    last_contacted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class ProductCategory(Stamped, Base):
    __tablename__ = "product_categories"
    org_id: Mapped[int] = org_fk()
    name: Mapped[str] = mapped_column(String(120))
    description: Mapped[str] = mapped_column(Text, default="")


class Product(Stamped, Base):
    """Source of truth for price/stock. The AI may never invent these."""
    __tablename__ = "products"
    org_id: Mapped[int] = org_fk()
    category_id: Mapped[int | None] = mapped_column(ForeignKey("product_categories.id", ondelete="SET NULL"), nullable=True)
    name: Mapped[str] = mapped_column(String(160), index=True)
    sku: Mapped[str] = mapped_column(String(60), default="")
    description: Mapped[str] = mapped_column(Text, default="")
    price: Mapped[float] = mapped_column(Float, default=0)
    currency: Mapped[str] = mapped_column(String(8), default="PKR")
    stock_quantity: Mapped[int] = mapped_column(Integer, default=0)
    availability: Mapped[str] = mapped_column(String(20), default="in_stock")  # in_stock|low_stock|out_of_stock|preorder
    features: Mapped[list] = mapped_column(JSON, default=list)
    specifications: Mapped[dict] = mapped_column(JSON, default=dict)
    faqs: Mapped[list] = mapped_column(JSON, default=list)  # [{"q":..., "a":...}]
    active: Mapped[bool] = mapped_column(Boolean, default=True)


class Document(Stamped, Base):
    __tablename__ = "documents"
    org_id: Mapped[int] = org_fk()
    title: Mapped[str] = mapped_column(String(200))
    filename: Mapped[str] = mapped_column(String(200))
    file_type: Mapped[str] = mapped_column(String(10))
    version: Mapped[int] = mapped_column(Integer, default=1)
    status: Mapped[str] = mapped_column(String(20), default="indexed")  # processing|indexed|failed
    chunk_count: Mapped[int] = mapped_column(Integer, default=0)
    char_count: Mapped[int] = mapped_column(Integer, default=0)
    checksum: Mapped[str] = mapped_column(String(64), default="")
    flagged_injection: Mapped[bool] = mapped_column(Boolean, default=False)
    chunks = relationship("DocumentChunk", cascade="all, delete-orphan", back_populates="document")


class DocumentChunk(Stamped, Base):
    __tablename__ = "document_chunks"
    org_id: Mapped[int] = org_fk()
    document_id: Mapped[int] = mapped_column(ForeignKey("documents.id", ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer)
    text: Mapped[str] = mapped_column(Text)
    # JSON vector now; on PostgreSQL migrate this column to pgvector `vector(256)`.
    embedding: Mapped[list] = mapped_column(JSON, default=list)
    document = relationship("Document", back_populates="chunks")


class AIAgent(Stamped, Base):
    __tablename__ = "ai_agents"
    org_id: Mapped[int] = org_fk()
    name: Mapped[str] = mapped_column(String(120))
    role: Mapped[str] = mapped_column(String(40), default="sales")  # sales|support|hybrid
    business_name: Mapped[str] = mapped_column(String(160), default="")
    tone: Mapped[str] = mapped_column(String(80), default="warm, polite, concise")
    language: Mapped[str] = mapped_column(String(10), default="auto")  # auto|en|ur
    voice: Mapped[str] = mapped_column(String(80), default="default")
    greeting: Mapped[str] = mapped_column(Text, default="")
    system_instructions: Mapped[str] = mapped_column(Text, default="")
    objectives: Mapped[str] = mapped_column(Text, default="")
    qualification_questions: Mapped[list] = mapped_column(JSON, default=list)
    objection_handling: Mapped[str] = mapped_column(Text, default="")
    escalation_rules: Mapped[str] = mapped_column(Text, default="")
    max_duration_seconds: Mapped[int] = mapped_column(Integer, default=600)
    allowed_tools: Mapped[list] = mapped_column(JSON, default=list)
    allow_inbound: Mapped[bool] = mapped_column(Boolean, default=True)
    allow_outbound: Mapped[bool] = mapped_column(Boolean, default=True)
    version: Mapped[int] = mapped_column(Integer, default=1)
    active: Mapped[bool] = mapped_column(Boolean, default=True)


class ProviderConfig(Stamped, Base):
    __tablename__ = "provider_configs"
    __table_args__ = (UniqueConstraint("org_id", "kind", name="uq_provider_org_kind"),)
    org_id: Mapped[int] = org_fk()
    kind: Mapped[str] = mapped_column(String(20))  # llm|stt|tts|telephony
    provider: Mapped[str] = mapped_column(String(40))
    settings: Mapped[dict] = mapped_column(JSON, default=dict)
    secret_encrypted: Mapped[str] = mapped_column(Text, default="")
    enabled: Mapped[bool] = mapped_column(Boolean, default=True)


class Campaign(Stamped, Base):
    __tablename__ = "campaigns"
    org_id: Mapped[int] = org_fk()
    name: Mapped[str] = mapped_column(String(160))
    status: Mapped[str] = mapped_column(String(20), default="draft")  # draft|scheduled|running|paused|stopped|completed
    agent_id: Mapped[int | None] = mapped_column(ForeignKey("ai_agents.id", ondelete="SET NULL"), nullable=True)
    product_ids: Mapped[list] = mapped_column(JSON, default=list)
    objective: Mapped[str] = mapped_column(Text, default="")
    script: Mapped[str] = mapped_column(Text, default="")
    language: Mapped[str] = mapped_column(String(10), default="auto")
    voice: Mapped[str] = mapped_column(String(80), default="default")
    schedule_start: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    max_retries: Mapped[int] = mapped_column(Integer, default=2)
    retry_interval_minutes: Mapped[int] = mapped_column(Integer, default=120)
    enforce_calling_hours: Mapped[bool] = mapped_column(Boolean, default=True)


class CampaignLead(Stamped, Base):
    __tablename__ = "campaign_leads"
    __table_args__ = (UniqueConstraint("campaign_id", "lead_id", name="uq_campaign_lead"),)
    org_id: Mapped[int] = org_fk()
    campaign_id: Mapped[int] = mapped_column(ForeignKey("campaigns.id", ondelete="CASCADE"), index=True)
    lead_id: Mapped[int] = mapped_column(ForeignKey("leads.id", ondelete="CASCADE"), index=True)
    status: Mapped[str] = mapped_column(String(20), default="pending")  # pending|calling|done|failed|skipped|retry
    attempts: Mapped[int] = mapped_column(Integer, default=0)
    skip_reason: Mapped[str] = mapped_column(String(120), default="")
    next_attempt_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    last_outcome: Mapped[str] = mapped_column(String(30), default="")


class InboundNumber(Stamped, Base):
    __tablename__ = "inbound_numbers"
    __table_args__ = (UniqueConstraint("phone_number", name="uq_inbound_phone"),)
    org_id: Mapped[int] = org_fk()
    phone_number: Mapped[str] = mapped_column(String(32))
    label: Mapped[str] = mapped_column(String(120), default="")
    agent_id: Mapped[int | None] = mapped_column(ForeignKey("ai_agents.id", ondelete="SET NULL"), nullable=True)
    enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    greeting: Mapped[str] = mapped_column(Text, default="")
    languages: Mapped[list] = mapped_column(JSON, default=lambda: ["en", "ur"])
    business_hours_start: Mapped[int] = mapped_column(Integer, default=9)
    business_hours_end: Mapped[int] = mapped_column(Integer, default=18)
    after_hours_message: Mapped[str] = mapped_column(Text, default="")
    handoff_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    handoff_number: Mapped[str] = mapped_column(String(32), default="")
    fallback_message: Mapped[str] = mapped_column(Text, default="")
    max_duration_seconds: Mapped[int] = mapped_column(Integer, default=600)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=True)


class Call(Stamped, Base):
    __tablename__ = "calls"
    org_id: Mapped[int] = org_fk()
    direction: Mapped[str] = mapped_column(String(10))  # inbound|outbound
    status: Mapped[str] = mapped_column(String(20), default="in_progress")  # ringing|in_progress|completed|missed|failed|handoff
    is_simulation: Mapped[bool] = mapped_column(Boolean, default=True)
    provider: Mapped[str] = mapped_column(String(30), default="simulation")
    provider_call_id: Mapped[str] = mapped_column(String(80), default="")
    from_number: Mapped[str] = mapped_column(String(32), default="")
    to_number: Mapped[str] = mapped_column(String(32), default="")
    customer_id: Mapped[int | None] = mapped_column(ForeignKey("customers.id", ondelete="SET NULL"), nullable=True, index=True)
    lead_id: Mapped[int | None] = mapped_column(ForeignKey("leads.id", ondelete="SET NULL"), nullable=True, index=True)
    campaign_id: Mapped[int | None] = mapped_column(ForeignKey("campaigns.id", ondelete="SET NULL"), nullable=True, index=True)
    agent_id: Mapped[int | None] = mapped_column(ForeignKey("ai_agents.id", ondelete="SET NULL"), nullable=True)
    language: Mapped[str] = mapped_column(String(10), default="en")
    outcome: Mapped[str] = mapped_column(String(30), default="")
    lead_class: Mapped[str] = mapped_column(String(20), default="")
    summary: Mapped[str] = mapped_column(Text, default="")
    state: Mapped[dict] = mapped_column(JSON, default=dict)  # conversation state / qualification signals
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    answered_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    duration_seconds: Mapped[int] = mapped_column(Integer, default=0)
    handoff_requested: Mapped[bool] = mapped_column(Boolean, default=False)
    recording_allowed: Mapped[bool] = mapped_column(Boolean, default=False)
    messages = relationship("ConversationMessage", cascade="all, delete-orphan", order_by="ConversationMessage.id")
    events = relationship("CallEvent", cascade="all, delete-orphan", order_by="CallEvent.id")


class CallEvent(Stamped, Base):
    __tablename__ = "call_events"
    org_id: Mapped[int] = org_fk()
    call_id: Mapped[int] = mapped_column(ForeignKey("calls.id", ondelete="CASCADE"), index=True)
    type: Mapped[str] = mapped_column(String(40))
    data: Mapped[dict] = mapped_column(JSON, default=dict)


class ConversationMessage(Stamped, Base):
    __tablename__ = "conversation_messages"
    org_id: Mapped[int] = org_fk()
    call_id: Mapped[int] = mapped_column(ForeignKey("calls.id", ondelete="CASCADE"), index=True)
    role: Mapped[str] = mapped_column(String(12))  # agent|customer|system
    text: Mapped[str] = mapped_column(Text)
    language: Mapped[str] = mapped_column(String(10), default="en")
    intent: Mapped[str] = mapped_column(String(40), default="")
    meta: Mapped[dict] = mapped_column(JSON, default=dict)  # entities, tools, sources, grounding


class FollowUp(Stamped, Base):
    __tablename__ = "followups"
    org_id: Mapped[int] = org_fk()
    customer_id: Mapped[int | None] = mapped_column(ForeignKey("customers.id", ondelete="CASCADE"), nullable=True)
    lead_id: Mapped[int | None] = mapped_column(ForeignKey("leads.id", ondelete="CASCADE"), nullable=True)
    call_id: Mapped[int | None] = mapped_column(ForeignKey("calls.id", ondelete="SET NULL"), nullable=True)
    assigned_rep_id: Mapped[int | None] = mapped_column(ForeignKey("sales_reps.id", ondelete="SET NULL"), nullable=True)
    title: Mapped[str] = mapped_column(String(200))
    notes: Mapped[str] = mapped_column(Text, default="")
    due_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    status: Mapped[str] = mapped_column(String(15), default="open")  # open|done|cancelled
    channel: Mapped[str] = mapped_column(String(15), default="call")


class Activity(Stamped, Base):
    __tablename__ = "activities"
    org_id: Mapped[int] = org_fk()
    customer_id: Mapped[int | None] = mapped_column(ForeignKey("customers.id", ondelete="CASCADE"), nullable=True, index=True)
    lead_id: Mapped[int | None] = mapped_column(ForeignKey("leads.id", ondelete="CASCADE"), nullable=True, index=True)
    call_id: Mapped[int | None] = mapped_column(ForeignKey("calls.id", ondelete="SET NULL"), nullable=True)
    type: Mapped[str] = mapped_column(String(30))  # call|note|status_change|followup|inquiry|case|consent
    title: Mapped[str] = mapped_column(String(200))
    body: Mapped[str] = mapped_column(Text, default="")
    created_by: Mapped[str] = mapped_column(String(80), default="system")


class Inquiry(Stamped, Base):
    __tablename__ = "customer_inquiries"
    org_id: Mapped[int] = org_fk()
    customer_id: Mapped[int | None] = mapped_column(ForeignKey("customers.id", ondelete="SET NULL"), nullable=True)
    call_id: Mapped[int | None] = mapped_column(ForeignKey("calls.id", ondelete="SET NULL"), nullable=True)
    product_id: Mapped[int | None] = mapped_column(ForeignKey("products.id", ondelete="SET NULL"), nullable=True)
    subject: Mapped[str] = mapped_column(String(200))
    details: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(15), default="open")  # open|answered|closed


class SupportCase(Stamped, Base):
    __tablename__ = "support_cases"
    org_id: Mapped[int] = org_fk()
    customer_id: Mapped[int | None] = mapped_column(ForeignKey("customers.id", ondelete="SET NULL"), nullable=True)
    call_id: Mapped[int | None] = mapped_column(ForeignKey("calls.id", ondelete="SET NULL"), nullable=True)
    subject: Mapped[str] = mapped_column(String(200))
    details: Mapped[str] = mapped_column(Text, default="")
    priority: Mapped[str] = mapped_column(String(10), default="normal")  # low|normal|high|urgent
    status: Mapped[str] = mapped_column(String(15), default="open")  # open|in_progress|resolved|closed
    assigned_rep_id: Mapped[int | None] = mapped_column(ForeignKey("sales_reps.id", ondelete="SET NULL"), nullable=True)


class Notification(Stamped, Base):
    __tablename__ = "notifications"
    org_id: Mapped[int] = org_fk()
    kind: Mapped[str] = mapped_column(String(30))
    title: Mapped[str] = mapped_column(String(200))
    body: Mapped[str] = mapped_column(Text, default="")
    link: Mapped[str] = mapped_column(String(200), default="")
    read: Mapped[bool] = mapped_column(Boolean, default=False)


class SuppressionEntry(Stamped, Base):
    __tablename__ = "suppression_list"
    __table_args__ = (UniqueConstraint("org_id", "phone", name="uq_suppress_org_phone"),)
    org_id: Mapped[int] = org_fk()
    phone: Mapped[str] = mapped_column(String(32))
    reason: Mapped[str] = mapped_column(String(120), default="opt_out")
    source: Mapped[str] = mapped_column(String(40), default="manual")


class ConsentRecord(Stamped, Base):
    __tablename__ = "consent_records"
    org_id: Mapped[int] = org_fk()
    customer_id: Mapped[int | None] = mapped_column(ForeignKey("customers.id", ondelete="CASCADE"), nullable=True)
    phone: Mapped[str] = mapped_column(String(32), default="")
    status: Mapped[str] = mapped_column(String(15))  # granted|denied|revoked
    channel: Mapped[str] = mapped_column(String(20), default="call")
    evidence: Mapped[str] = mapped_column(Text, default="")


class AuditLog(Stamped, Base):
    __tablename__ = "audit_logs"
    org_id: Mapped[int] = org_fk()
    user_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    user_email: Mapped[str] = mapped_column(String(200), default="")
    action: Mapped[str] = mapped_column(String(60))
    entity: Mapped[str] = mapped_column(String(60), default="")
    entity_id: Mapped[str] = mapped_column(String(40), default="")
    detail: Mapped[dict] = mapped_column(JSON, default=dict)
    ip: Mapped[str] = mapped_column(String(60), default="")
