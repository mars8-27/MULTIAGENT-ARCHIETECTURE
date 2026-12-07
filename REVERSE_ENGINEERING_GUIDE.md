# Reverse-Engineering & Code Quality Walkthrough

This guide maps every engineering standard from **AI-Assisted Code Quality: Professional Guidelines** directly to the files in **Multi-Agent Customer Support System** so you can reverse-engineer the codebase layer by layer and prepare for technical interviews.

## 1. End-to-End Request Flow (Read in This Order)

1. **Entry & Middleware (`backend/app/main.py`)**: FastAPI app factory wires CORS, builds the dependency container (`app/services/container.py`), registers routers, and installs a global exception handler that logs error types safely without leaking stack traces.

2. **Authentication & RBAC (`backend/app/core/security.py`, `backend/app/api/auth.py`)**: Passwords are salted and hashed with PBKDF2-HMAC-SHA256 (`120,000` iterations) and verified with `hmac.compare_digest`. Protected endpoints enforce least-privilege RBAC via `require_roles({...})`.

3. **Input Validation (`backend/app/schemas/support.py`)**: Every request body and query parameter is validated on the backend (lengths, enums, regexes, pagination bounds) before reaching business logic.

4. **Checkpointed Multi-Agent Graph (`backend/app/agents/graph.py`)**:

   * `intake_guard`: Screens for prompt injection (`app/utils/safety.py`) and angry sentiment (`<= -0.6`). Blocks injections and immediately escalates angry users.

   * `router_node`: Calls `ModelRouterClient.classify_intent()` (`app/agents/llm_router.py`), using a fast/cheap model tier + normalized prompt cache to minimize cost per ticket.

   * `specialist_node`: Dispatches to `order_agent`, `refund_agent`, `technical_agent`, or `complaint_agent`. Tracks `failed_attempts` and escalates after 2 failures.

   * `finalize_node`: Persists assistant reply and updated conversation status.

   * After **every single node**, `StateCheckpointer.save()` (`app/core/checkpoint.py`) writes the graph state to the `checkpoints` table (and Redis if configured), enabling mid-conversation crash recovery via `POST /api/v1/chat/{conversation_id}/resume`.

5. **MCP Tool Server (`backend/app/mcp/server.py`)**:

   * Enforces per-agent **tool allow-lists** (`AGENT_TOOL_ALLOWLIST`): `order_agent` can only read orders and is physically blocked from invoking `initiate_refund`.

   * Validates tool arguments with dedicated Pydantic models (`GetOrderStatusArgs`, `InitiateRefundArgs`, etc.).

   * Enforces **customer ownership** so Customer A cannot read or refund Customer B's order (IDOR defense).

6. **Refund Policy Gate, Idempotency & Compensating Saga (`backend/app/services/refund_service.py`)**:

   * **Stage 1 (AI request):** Checks order ownership, status (`delivered`), and 30-day window; enforces `idempotency_key` uniqueness in SQL so retries never create duplicate refunds; saves status `pending_approval` and publishes to `support.approvals`.

   * **Stage 2 (Human approval):** A `refund_approver` or `admin` approves via `POST /api/v1/approvals/{id}/decision`. Execution runs as a 3-step Saga: (1) mark `processing`, (2) disburse via `PaymentGatewayClient` wrapped in `CircuitBreaker` + timeout (`app/core/resilience.py`), (3) update order to `refunded` and refund to `completed`. If step 2 or 3 fails, the compensating block calls `reverse_disbursement()` and marks the refund `compensated`.

7. **Event-Driven Handoff & Multi-Channel Webhooks (`backend/app/services/handoff_service.py`, `backend/app/api/webhooks.py`)**:

   * Escalations create a structured summary in `handoffs` and publish to Pub/Sub topic `support.handoffs` (`app/core/pubsub.py`).

   * WhatsApp and Email webhooks verify `X-Signature-256` HMAC-SHA256 digests over the raw request body in constant time before parsing.

8. **Observability & Analytics (`backend/app/core/tracing.py`, `backend/app/services/analytics_service.py`)**:

   * Every span records agent, model, cache hit, token counts, USD cost, latency, and status (`ok` / `error` / `blocked`) to `audit_traces` (and Langfuse when keys are set), feeding `GET /api/v1/analytics/summary`.

## 2. Guidelines-to-Code Quality Mapping

| Handbook Guideline | Where It Is Implemented | How to Verify It | 
| ----- | ----- | ----- | 
| Separation of responsibilities (UI / API / Service / Repo / DB) | `frontend/src/`, `app/api/`, `app/services/`, `app/repositories/`, `migrations/` | Inspect `approvals.py` -> `refund_service.py` -> `support_repository.py` | 
| No hardcoded secrets; safe `.env.example` | `app/core/config.py`, `.env.example`, `.gitignore` | `APP_ENV=production` raises if `JWT_SECRET_KEY` is missing | 
| Password hashing & backend RBAC | `app/core/security.py`, `app/api/approvals.py`, `app/api/handoffs.py` | `test_security_and_injection.py` verifies 401/403 & IDOR denial | 
| Parameterized SQL & migrations | `app/repositories/support_repository.py`, `migrations/001_initial_schema.sql` | Zero string-formatted SQL; PKs, FKs, UNIQUE, CHECK, and indexes enforced | 
| Safe logging without secret leaks | `app/core/logging.py` (`redact_mapping`, `RedactingFilter`) | Tested in `test_security_and_injection.py` | 
| Idempotency, Saga Compensation & Circuit Breaker | `app/services/refund_service.py`, `app/core/resilience.py` | Tested in `test_resilience_saga_idempotency.py` | 
| Step Checkpointing & Crash Recovery | `app/core/checkpoint.py`, `app/agents/graph.py` | Tested with `SimulatedCrashError` + `resume_conversation()` | 
| 50 Scripted Simulated-User Evals | `backend/tests/test_simulated_evals.py` | Runs 50 diverse conversations and asserts pass/fail & resolution metrics | 

## 3. Interview Readiness Walkthrough (Section 10)

* **Why separate MCP allow-lists from the LLM prompt?** Prompts are soft instructions that prompt injection can override; enforcing `AGENT_TOOL_ALLOWLIST` in `MCPToolServer.invoke()` is a deterministic server-side security boundary.

* **What happens if a refund succeeds at Stripe/payment gateway, then the database write fails?** The `except` block in `RefundService.decide_refund()` runs the compensating action (`payment_gateway.reverse_disbursement(payment_ref)`) and records `status = 'compensated'`, preventing silent financial drift.

* **How do you prevent double refunds on network retries?** Every refund request carries an `idempotency_key` backed by a `UNIQUE` database constraint and an early lookup in `RefundService.request_refund()` plus gateway-side key tracking.

* **How do you scale this to 10x more users?** Swap SQLite for PostgreSQL (already wired in `docker-compose.yml`), enable Redis for shared session checkpoints and Pub/Sub across stateless Uvicorn workers, keep fast/strong model routing + response caching active, and monitor p95 latency and cost/ticket via Langfuse.