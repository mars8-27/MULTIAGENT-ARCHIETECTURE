# Multi-Agent Customer Support System

![Python 3.11](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.92+-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

A production-ready **Multi-Agent Customer Support Platform** where specialized AI agents handle order tracking, policy-gated refunds, technical troubleshooting, and complaint escalations through an allow-listed MCP tool server—complete with human-in-the-loop refund approvals, compensating sagas, step-by-step crash checkpointing, circuit breakers, Langfuse-compatible cost tracing, and a 50-scenario simulated-user evaluation harness.

> Built following strict production engineering standards: clean layered architecture, backend RBAC & IDOR protection, parameterized SQL migrations, secret-redacting logs, and automated CI testing. See [`REVERSE_ENGINEERING_GUIDE.md`](./REVERSE_ENGINEERING_GUIDE.md) for a file-by-file architecture walkthrough and interview prep guide.

## System Architecture

```mermaid
flowchart LR
    Channels[Web Widget / WhatsApp / Email] --> Guard[Intake Guard: Prompt-Injection & Sentiment]
    Guard -->|Blocked| Trace[(Audit Traces / Langfuse)]
    Guard -->|Angry Sentiment| Handoff[Event-Driven Handoff Pub/Sub]
    Guard -->|Safe| Router[Router Agent + Model Routing & Cache]
    Router --> Order[Order Agent]
    Router --> Refund[Refund Agent]
    Router --> Tech[Technical Agent]
    Router --> Complaint[Complaint Agent]
    Order & Refund & Tech & Complaint --> MCP[MCP Tool Server: Per-Agent Allow-Lists & Pydantic Validation]
    MCP -->|Read-Only| DB[(PostgreSQL / SQLite)]
    MCP -->|Money-Moving| Gate[Policy Check + Human Approval Queue]
    Gate -->|Approved| Saga[Compensating Refund Saga + Circuit Breaker]
    Saga --> Payment[Payment Gateway]
    Router & Order & Refund & Tech --> Chk[(Step Checkpoints / Redis)]
```

## Portfolio & Engineering Highlights

- **Checkpointed Multi-Agent State Machine:** Persists graph state after every node (`intake_guard` -> `router_node` -> `specialist_node` -> `finalize_node`) so crashes resume mid-conversation via `POST /api/v1/chat/{id}/resume`.
- **Financial Safety (Idempotency + Human Gate + Compensating Saga):** Refund requests enforce unique idempotency keys, 30-day delivery policy checks, and human reviewer approval before running a 3-step saga that automatically reverses payment disbursements if a downstream step fails.
- **Defense-in-Depth Security:** PBKDF2-HMAC-SHA256 salted password hashing, HS256 JWT auth, least-privilege backend RBAC, cross-account IDOR protection, HMAC-SHA256 webhook verification, prompt-injection screening, per-agent MCP tool allow-lists, and secret-redacting logs.
- **Resilience & Cost Control:** Circuit breaker (`CLOSED -> OPEN -> HALF_OPEN`) and timeouts on external calls with graceful human fallback, fast/strong model routing with prompt caching, and an admin analytics dashboard tracking AI resolution rate and cost per resolved ticket.
- **Automated Regression Evals:** 17 test suites including 50 scripted simulated-user conversations executed automatically in GitHub Actions (`.github/workflows/ci.yml`).

## Folder Structure (VS Code & GitHub Ready)

```text
multi-agent-support-system/
├── .github/
│   ├── workflows/ci.yml             # GitHub Actions CI (backend tests + evals + frontend build)
│   └── PULL_REQUEST_TEMPLATE.md     # Definition-of-Done PR checklist
├── .vscode/
│   ├── extensions.json              # Recommended VS Code extensions
│   ├── launch.json                  # F5 debug configs (FastAPI server & test suite)
│   ├── settings.json                # Python interpreter, unittest discovery, format-on-save
│   └── tasks.json                   # One-click migrate, test, dev server & Docker tasks
├── backend/
│   ├── app/
│   │   ├── api/                     # FastAPI routes (auth, chat, approvals, handoffs, webhooks, analytics)
│   │   ├── agents/                  # Checkpointed multi-agent graph & cost-aware LLM router
│   │   ├── core/                    # Config, security/RBAC, logging, circuit breaker, pub/sub, tracing, checkpoints
│   │   ├── mcp/                     # MCP tool server with allow-lists & argument validation
│   │   ├── repositories/            # Parameterized SQLite/PostgreSQL repository & transactions
│   │   ├── schemas/                 # Strict Pydantic request/response contracts
│   │   ├── services/                # Refund saga, handoff service, payment gateway, analytics, DI container
│   │   ├── utils/                   # Prompt-injection detection, XSS sanitization, sentiment scoring
│   │   └── main.py                  # FastAPI entrypoint & safe error handler
│   ├── migrations/                  # Numbered SQL schema/seed migrations + migrate.py
│   ├── tests/                       # Security, resilience/saga, API integration & 50-scenario eval tests
│   ├── Dockerfile
│   ├── pyproject.toml
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/              # ChatWidget, ApprovalQueue, HandoffInbox, AnalyticsDashboard
│   │   ├── hooks/                   # useChatSession
│   │   ├── pages/                   # SupportPortalPage
│   │   ├── services/                # Typed API client
│   │   ├── styles/                  # Global CSS
│   │   └── types/                   # TypeScript interfaces
│   ├── index.html
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── docker-compose.yml               # PostgreSQL + Redis + FastAPI + Vite full stack
├── Makefile                         # Developer shortcuts (setup, migrate, test, run)
├── .env.example                     # Safe placeholder environment variables
├── .gitignore
├── LICENSE
├── README.md
└── REVERSE_ENGINEERING_GUIDE.md
```

## Quick Start in VS Code

1. Unzip `multi-agent-support-system.zip` and open the `multi-agent-support-system/` folder in **VS Code** (`File -> Open Folder`).
2. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
3. Create the Python virtual environment and install dependencies:
   ```bash
   cd backend
   python3 -m venv .venv
   source .venv/bin/activate   # Windows PowerShell: .venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   python3 -m migrations.migrate
   ```
4. Press **`Ctrl+Shift+P` -> `Tasks: Run Test Task`** (or run `PYTHONPATH=. python3 -m unittest discover -s tests -v` in `backend/`) to execute all 17 test suites and 50 simulated-user evals.
5. Press **`F5`** and select **Backend: FastAPI (Uvicorn)** to launch the API at `http://localhost:8000/docs`, and start the frontend in a second terminal (`cd frontend && npm install && npm run dev`).

### Demo Accounts (Default Password: `SupportDemo!2026`)

| Role | Email | Sample Data / Access |
| :--- | :--- | :--- |
| Customer | `maya.patel@example.com` | Orders `ORD-1001` (delivered), `ORD-1002` (in transit), `ORD-1003` (>30d delivered) |
| Customer | `alex.chen@example.com` | Orders `ORD-2001` (delivered), `ORD-2002` (processing) |
| Support Agent | `priya.nair@support.example.com` | Handoff Inbox, Traces, Analytics |
| Refund Approver | `david.kim@support.example.com` | Refund Approval Gate, Traces, Analytics |
| Admin | `admin@support.example.com` | Full access including MCP tool invocation endpoint |

## Uploading to GitHub

1. Update `[Your Name]` in `LICENSE` (and optionally add screenshots of the running UI to a `docs/` folder).
2. Create a new empty repository on GitHub (e.g., `multi-agent-customer-support`), then run inside the project root:
   ```bash
   git init -b main
   git add .
   git status   # Confirm .env and *.db are NOT staged
   git commit -m "Initial commit: production-ready multi-agent customer support system"
   git remote add origin https://github.com/<your-username>/multi-agent-customer-support.git
   git push -u origin main
   ```
3. Open the **Actions** tab on GitHub to see the CI pipeline automatically run migrations, all security/saga/API/eval tests, and the frontend TypeScript build.

## API Reference

| Method & Path | Role Required | Purpose |
| :--- | :--- | :--- |
| `GET /health` | Public | Liveness check |
| `POST /api/v1/auth/login` | Public | Verify PBKDF2 password & issue signed HS256 JWT |
| `POST /api/v1/chat` | Authenticated | Run a turn through the checkpointed multi-agent graph |
| `POST /api/v1/chat/{id}/resume` | Owner / Agent / Admin | Resume a crashed conversation from its latest checkpoint |
| `GET /api/v1/chat/{id}/traces` | Agent / Approver / Admin | Inspect span traces, USD costs, and step checkpoints |
| `GET /api/v1/approvals` | `refund_approver`, `admin` | Paginated refund approval queue |
| `POST /api/v1/approvals/{id}/decision` | `refund_approver`, `admin` | Approve (executes compensating saga) or reject refund |
| `GET /api/v1/handoffs` | `support_agent`, `admin` | Paginated human handoff inbox |
| `POST /api/v1/handoffs/{id}/resolve` | `support_agent`, `admin` | Resolve an escalated handoff ticket |
| `POST /api/v1/webhooks/whatsapp` | HMAC `X-Signature-256` | Inbound WhatsApp channel |
| `POST /api/v1/webhooks/email` | HMAC `X-Signature-256` | Inbound Email channel |
| `GET /api/v1/analytics/summary` | Agent / Approver / Admin | AI resolution rate, cost per resolved ticket, cache hit rate |
