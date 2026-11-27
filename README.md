# VoxDesk
### AI Voice Sales & Customer Support Platform

<p align="center">
  <strong>Turn customer conversations into sales, support, and actionable insights.</strong>
</p>

<p align="center">
  An AI-powered voice automation platform with inbound & outbound calling, conversational AI, built-in CRM, knowledge retrieval, campaign automation, and business analytics.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-Backend-blue?logo=python" />
  <img src="https://img.shields.io/badge/FastAPI-API-009688?logo=fastapi" />
  <img src="https://img.shields.io/badge/AI-Ollama%20%7C%20RAG-purple" />
  <img src="https://img.shields.io/badge/Voice-Urdu%20%26%20English-orange" />
  <img src="https://img.shields.io/badge/Status-Active%20Development-yellow" />
</p>

---

## What is VoxDesk?

VoxDesk is a business-focused AI voice platform designed to automate customer conversations, qualify sales leads, handle support inquiries, manage follow-ups, and centralize customer operations.

It combines a voice AI engine with a CRM, knowledge base, campaign management, compliance controls, and analytics — enabling businesses to manage customer interactions from a single platform.

Whether a customer is asking about a product, requesting support, showing buying intent, or needing a follow-up, VoxDesk provides a unified workflow for managing that conversation.

**The goal:** Move beyond simple AI conversations and build an AI system that can understand customers, use business information, manage workflows, and know when a human needs to take over.

---

## Platform Preview

<!-- Add your dashboard screenshots here when available -->

| Dashboard | Purpose |
|---|---|
| 📞 Voice Console | Manage and interact with simulated calls |
| 👥 CRM | Customers, leads, pipeline and activities |
| 🧠 Knowledge Base | Upload business documents and retrieve information |
| 📢 Campaigns | Manage automated calling campaigns |
| 📊 Analytics | Monitor business and call activity |
| ⚙️ Organization | Manage users, roles and settings |

---

## Core Features

### 📞 AI Voice Operations

Inbound and outbound calling workflows powered by a shared conversational engine.

- Incoming call handling
- Outgoing call workflows
- Interactive live call console
- Browser microphone interaction
- Text-based call simulation
- Urdu and English conversation support
- Conversation summaries
- Lead qualification
- Silence and interruption handling
- Human handoff
- Customer opt-out handling

> Calls currently operate through a simulation provider unless a compatible telephony provider is configured.

---

### 🧠 Conversational AI Engine

A shared `ConversationEngine` powers both incoming and outgoing interactions.

The engine is responsible for:

- Understanding customer intent
- Extracting entities and requirements
- Retrieving relevant business information
- Answering product-related questions
- Handling objections
- Qualifying leads
- Managing conversation context
- Detecting escalation requirements
- Handling customer opt-outs

The conversation logic remains independent of the telephony provider, allowing the same AI workflow to be reused across calling scenarios.

---

### 🏢 Built-in CRM

Customer conversations are connected with business operations rather than isolated chat history.

**Customer management**
- Customer profiles
- Contact records
- Interaction history
- Customer inquiries
- Support cases

**Sales management**
- Lead tracking
- Lead qualification
- Pipeline management
- Sales representatives
- Product catalog
- Product categories

**Workflow management**
- Follow-ups
- Activities
- Notifications
- CSV/XLSX lead imports

---

### 📚 Business Knowledge & RAG

Give the AI access to business-specific information instead of relying only on general model knowledge.

Supported file types:

`PDF · DOCX · TXT · CSV`

Knowledge pipeline capabilities:

- Document ingestion
- Text extraction
- Chunking
- Hybrid retrieval
- Context-aware responses
- Source citations
- Document versioning
- Re-indexing
- No-answer fallback
- Prompt-injection sanitization

Product prices and stock information are retrieved from the product catalog. Optional LLM responses are validated against available data to prevent unsupported product claims.

---

### 📈 Campaign Automation

Create and manage outbound calling campaigns through a centralized campaign workflow.

- Campaign creation
- Campaign editing
- Campaign duplication
- Start / pause / resume / stop
- Retry handling
- Campaign progress tracking
- Compliance-based skips
- Customer qualification
- Follow-up workflows

Campaign operations include safeguards for calling eligibility and duplicate-call prevention.

---

### 📊 Analytics & Insights

Monitor customer engagement and business operations.

- Call activity
- Conversation outcomes
- Lead classification
- Campaign progress
- Customer activity
- Sales pipeline information
- Call summaries

The analytics layer helps businesses understand how conversations translate into customer engagement and sales opportunities.

---

### 🔐 Enterprise-Oriented Platform

Designed with multi-organization support and access control.

- Multi-tenant architecture
- Organization-level data isolation
- Role-based access control
- Five platform roles
- JWT authentication
- Access and refresh tokens
- bcrypt password hashing
- Audit logs
- Encrypted provider secrets
- Authentication rate limiting
- WebSocket live events

---

## How It Works

```mermaid
flowchart LR
    A[Customer] --> B[Inbound / Outbound Call]
    B --> C[Voice Processing]
    C --> D[Conversation Engine]
    D --> E[Intent & Qualification]
    E --> F[Knowledge Retrieval]
    E --> G[Product Tools]
    F --> H[AI Response]
    G --> H
    H --> I[Voice Response]
    I --> J{Resolution}
    J -->|Resolved| K[CRM Update]
    J -->|Needs Human| L[Human Handoff]
    K --> M[Analytics & Follow-up]
```

### Conversation Lifecycle

1. A customer interacts with the platform through an incoming or outgoing call workflow.
2. Speech or text is processed into a conversation input.
3. The conversation engine determines intent and extracts relevant information.
4. Business data and knowledge-base information are retrieved when required.
5. The AI generates an appropriate response.
6. The conversation continues, ends, or escalates to a human.
7. Customer records, lead information, and conversation activity are updated.

---

## Architecture

VoxDesk uses a modular architecture with provider adapters and reusable business services.

```mermaid
flowchart TB
    subgraph UI["Frontend"]
        A[Dashboard]
        B[Voice Console]
        C[CRM & Campaigns]
        D[Analytics]
    end

    subgraph API["Backend - FastAPI"]
        E[REST API]
        F[Authentication & RBAC]
        G[Business Services]
        H[Conversation Engine]
        I[Knowledge Pipeline]
    end

    subgraph AI["AI & Voice Layer"]
        J[LLM Adapter]
        K[STT Adapter]
        L[TTS Adapter]
        M[Telephony Adapter]
    end

    subgraph DATA["Data & Operations"]
        N[Database]
        O[Audit Logs]
        P[Campaign Scheduler]
        Q[Live Events]
    end

    A --> E
    B --> E
    C --> E
    D --> E

    E --> F
    E --> G
    G --> H
    G --> I

    H --> J
    H --> K
    H --> L
    H --> M

    G --> N
    G --> O
    G --> P
    E --> Q
```

### Architectural Principles

- Provider adapters instead of hardcoded AI services
- Shared conversational logic
- Modular business services
- Tenant-aware operations
- Configurable AI and voice components
- Compliance-aware campaign execution
- Human escalation
- Testable provider integrations

---

## Technology Stack

| Component | Technology |
|---|---|
| Backend | Python |
| API Framework | FastAPI |
| API Communication | REST, WebSocket |
| Authentication | JWT |
| Password Security | bcrypt |
| AI Engine | Rule-based, Ollama |
| Speech Recognition | Faster-Whisper |
| Speech Generation | Piper |
| Knowledge Retrieval | Hybrid RAG |
| Database Migrations | Alembic |
| Testing | Pytest |
| Frontend Testing | Vitest |
| E2E Testing | Playwright |
| AI Evaluation | Custom evaluation harness |

---

## Configurable AI Providers

VoxDesk uses adapters to select providers through environment configuration.

### Language Model

```env
LLM_PROVIDER=ollama
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=qwen3:1.7b
```

Available:

- `rule_based`
- `ollama`

### Speech Recognition

```env
STT_PROVIDER=faster_whisper
WHISPER_MODEL=base
```

Available:

- `null`
- `faster_whisper`

### Text-to-Speech

```env
TTS_PROVIDER=piper
PIPER_BINARY=
PIPER_VOICE=
```

Available:

- `null`
- `piper`

### Telephony

```env
TELEPHONY_PROVIDER=simulation

TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
```

Available:

- `simulation`
- `twilio`

The default simulation provider allows the call workflows to be explored without connecting a real phone service.

---

## Compliance & Calling Controls

Automated calling workflows include safeguards for customer consent and organization policies.

| Control | Description |
|---|---|
| Consent | Consent tracking |
| Opt-out | Customer opt-out management |
| Calling Hours | Organization-specific calling windows |
| Timezone | Organization timezone configuration |
| Duplicate Guard | Duplicate-call prevention |
| AI Disclosure | Disclosure in call greetings |
| Campaign Skips | Compliance-based campaign skipping |

Default configuration:

```env
DEFAULT_TIMEZONE=Asia/Karachi
CALLING_HOURS_START=9
CALLING_HOURS_END=20

SCHEDULER_ENABLED=false
```

Organization-specific settings can override applicable defaults.

---

## Quick Start

### Requirements

- Windows 10/11
- Python
- Node.js & npm
- Git

Optional:

- Ollama
- Faster-Whisper
- Piper
- Twilio account

### Clone

```bash
git clone https://github.com/YOUR-USERNAME/AI-Voice-Sales-and-Customer-Support-Platform.git

cd AI-Voice-Sales-and-Customer-Support-Platform
```

### Setup

```powershell
scripts\setup.ps1
```

The setup script prepares the development environment, dependencies, migrations, demo data, and frontend packages.

### Start Backend

```powershell
scripts\run-backend.ps1
```

API:

`http://localhost:8000`

Interactive API documentation:

`http://localhost:8000/docs`

### Start Frontend

Open another terminal:

```powershell
scripts\run-frontend.ps1
```

Frontend:

`http://localhost:3000`

### Demo Account

```text
Email:    demo@voxdesk.pk
Password: Demo@12345
```

> The demo account is for local development only. Disable it and change all credentials before deployment.

---

## Testing

Run the project test suite:

```powershell
scripts\run-tests.ps1
```

The testing workflow includes:

- Backend pytest tests
- AI evaluation harness
- Frontend type-checking
- Vitest
- Playwright end-to-end tests

Testing documentation:

- [Test Report](docs/TEST_REPORT.md)
- [AI Evaluation Report](evals/report.md)

---

## Repository Structure

```text
AI-Voice-Sales-and-Customer-Support-Platform/
│
├── backend/
├── frontend/
├── docs/
│   ├── ARCHITECTURE.md
│   ├── API.md
│   ├── LOCAL_SETUP.md
│   ├── TELEPHONY.md
│   ├── DEPLOYMENT.md
│   ├── DECISIONS.md
│   ├── PROGRESS.md
│   ├── KNOWN_LIMITATIONS.md
│   └── TEST_REPORT.md
│
├── evals/
│   └── report.md
│
├── scripts/
│   ├── setup.ps1
│   ├── setup.sh
│   ├── run-backend.ps1
│   ├── run-frontend.ps1
│   └── run-tests.ps1
│
└── README.md
```

---

## Documentation

| Documentation | |
|---|---|
| Architecture | [System design, layers and call sequences](docs/ARCHITECTURE.md) |
| API | [API reference](docs/API.md) |
| Local Setup | [Development setup](docs/LOCAL_SETUP.md) |
| Telephony | [Calling and provider configuration](docs/TELEPHONY.md) |
| Deployment | [Deployment guidance](docs/DEPLOYMENT.md) |
| Decisions | [Technical decisions](docs/DECISIONS.md) |
| Progress | [Project development status](docs/PROGRESS.md) |
| Limitations | [Known limitations](docs/KNOWN_LIMITATIONS.md) |
| Testing | [Test report](docs/TEST_REPORT.md) |
| AI Evaluation | [Evaluation results](evals/report.md) |

---

## Production Readiness

VoxDesk is currently under active development.

The platform provides a working development environment with simulated telephony and configurable AI components.

**Verified scope should not be confused with live production telephony.**

- Simulation workflows are available for local development.
- Twilio adapter implementation exists.
- Twilio adapter testing has used a mocked provider.
- Live Twilio calling has not been verified.
- Speech providers require their dependencies and model configuration.
- Production deployment requires security, infrastructure, provider and compliance validation.

Review [Known Limitations](docs/KNOWN_LIMITATIONS.md) before deployment.

---

## Roadmap

- [ ] Verify live telephony integration
- [ ] Production-grade inbound and outbound calling
- [ ] Real-time voice performance optimization
- [ ] Advanced multilingual support
- [ ] CRM integrations
- [ ] Improved campaign analytics
- [ ] Production monitoring and observability
- [ ] Deployment automation
- [ ] Expanded AI evaluation datasets

---

## Contributing

Contributions, ideas, bug reports, and feedback are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Implement your changes.
4. Run the relevant tests.
5. Open a pull request.

---

## License

No license has been added yet. Repository usage and redistribution rights remain subject to the owner's permission until a license is selected.

---

<p align="center">
  <strong>VoxDesk</strong><br/>
  Automating customer conversations with AI.
</p>
