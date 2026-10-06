# PRIORA: COMPLETE TECHNICAL AUDIT & MASTER ARCHITECTURE CONTEXT

> **DOCUMENT CLASSIFICATION:** Master Technical Context & Architecture Specification  
> **PROJECT NAME:** Priora (Intelligent Executive Priority Inbox & Decision Radar)  
> **VERSION:** 0.1.0 (Production Core & AI Synthesis Layer)  
> **AUDIT STATUS:** Verified Against Repository Source Files (`main` branch)  
> **AUDIENCE:** Software Architects, Technical Authors, Academic Report Writers, System Auditors  

---

## 1. Executive Project Identity & Overview

### 1.1 Official Project Identity
- **Project Name:** PRIORA
- **Concept Definition:** Priora is an enterprise-grade AI executive email assistant and intelligent priority inbox designed to help leaders and knowledge workers manage **attention and decision-making** rather than merely triaging chronological lists of emails.
- **Repository Architecture:** Full-stack TypeScript mono-application built with Next.js 16 (App Router), React 19, Better Auth, Prisma ORM v7, Neon Serverless PostgreSQL, Groq LPU high-speed inference, and Google Workspace cloud integrations.

### 1.2 The Real-World Problem Addressed
In contemporary knowledge-work environments, executive inboxes receive dozens to hundreds of emails daily. Conventional email clients (Gmail, Apple Mail, Outlook) present communications in a **strict reverse-chronological feed**, where:
1. **Attention Fragmentation:** Every incoming email demands equal visual weight, whether it is an urgent board-level contract approval or a routine marketing newsletter.
2. **Cognitive Triaging Tax:** Executives spend 2–3 hours each working day manually scanning threads, parsing unstructured prose, identifying implicit commitments, and tracking whether counterparties responded.
3. **Forgotten Commitments & Missed Deadlines:** Operational and interpersonal promises made inside message bodies get buried under new arrivals.
4. **Context Switching Overload:** Executives constantly toggle between email clients, calendar applications, and task managers to check free time or log action items.

### 1.3 Priora's Architectural Approach: Attention Management vs. Chronological Triage
Priora rejects the chronological inbox model in favor of an **Attention Management Paradigm**:
- **Source of Truth vs. AI Cache:** Remote Gmail infrastructure remains the definitive source of truth. Priora never attempts full mailbox replication; it maintains a high-velocity, rolling 15-day plain-text working dataset.
- **Zero Data Bloat & Executive Privacy:** Ingestion strictly isolates `text/plain` MIME parts. **Zero HTML bodies, zero tracking pixels, and zero raw binary attachments** are persisted to the database.
- **Sub-Second Intelligence Delivery:** To provide an instantaneous executive experience, Priora pairs Groq's Language Processing Unit (LPU) running low-latency open-weights models (`openai/gpt-oss-20b`, `groq/compound-mini`) with a persisted database cache layer.
- **Explainable Prioritization:** Rather than assigning opaque "important" flags, Priora computes quantitative urgency (0–100) and importance (0–100) scores with transparent natural-language reasoning.
- **Action-Oriented Decision Radar:** Extracts multi-party commitments (who owes what), identifies deadlines, drafts contextual replies across 5 distinct executive tones, and detects meeting intents for one-click calendar booking.
- **Safe Automation & Asynchronous Outbox:** Features atomic Compare-And-Swap (CAS) row locking for scheduled email dispatches and a 4-tier safety guardrail system (including an emergency kill switch and hostile sentiment bailout) to prevent erroneous auto-replies.

---

## 2. Technology Stack & Dependency Inventory

All dependencies have been audited against `/Users/aali/projects/priora/package.json` and active imports across `src/`:

| Technology / Library | Installed Version | Architectural Purpose | Implementation Location | Verified Role |
| :--- | :--- | :--- | :--- | :--- |
| **Next.js** | `16.2.12` | Full-stack web application framework (App Router) | `src/app/`, `next.config.ts` | Hosts React Server Components, server actions, client pages, and REST API route handlers. |
| **React** | `19.2.4` | UI component library | `src/components/` | Powers the reactive Three-Pane Workspace, popovers, and interactive dashboard views. |
| **TypeScript** | `^5` | Strict static typing | Throughout codebase | Provides end-to-end interface contracts between database, API, and UI components. |
| **Better Auth** | `^1.6.25` | Authentication & session management framework | `src/lib/auth.ts`, `src/lib/auth-client.ts` | Manages Google OAuth 2.0 PKCE flow, session cookies, and encrypted token persistence. |
| **Prisma ORM** | `^7.9.1` | Type-safe database ORM | `prisma/schema.prisma`, `src/lib/prisma.ts` | Defines data models, relationships, and generates client queries for PostgreSQL. |
| **@prisma/adapter-pg** | `^7.9.1` | Prisma v7 database driver adapter | `src/lib/prisma.ts` | Connects Prisma Client to PostgreSQL using native `pg.Pool`. |
| **PostgreSQL (Neon)** | Engine v16/17 | Relational serverless database | Neon Cloud | Stores user profiles, OAuth tokens, 15-day email cache, AI synthesis records, outbox queue, and audit logs. |
| **pg** | `^8.22.0` | Node.js PostgreSQL client driver | `src/lib/prisma.ts` | Connection pool manager (max 20 connections, 30s idle timeout) with SSL normalization. |
| **Groq SDK / REST** | Cloud API | Primary high-speed LLM inference engine | `src/lib/groq.ts` | Executes sub-400ms structured JSON extractions (`openai/gpt-oss-20b`, `groq/compound-mini`). |
| **@google/genai** | `^2.18.0` | Google Gemini API SDK (Secondary Failover) | `src/lib/gemini.ts` | Secondary fallback engine when Groq encounters rate limits or service interruptions. |
| **Google APIs (Gmail)**| REST API v1 | Remote email synchronization and sending | `src/lib/gmail-service.ts`, `src/lib/gmail-sync.ts` | Fetches threads, messages, and history deltas; sends emails and applies mailbox labels. |
| **Google APIs (Calendar)**| REST API v3 | Calendar event scheduling and free/busy query | `src/lib/calendar-service.ts` | Checks user availability and creates calendar events grounded in email content. |
| **Tailwind CSS** | `^4` | Utility-first CSS styling engine | `src/app/globals.css`, `postcss` | Modern design token system, dark-mode support, and custom responsive layouts. |
| **Zod** | `^3.24.2` | Runtime schema validation | `src/types/ai.ts`, API handlers | Validates incoming API payloads and structured LLM JSON outputs. |
| **Lucide React** | `^0.479.0` | SVG iconography | `src/components/` | Consistent enterprise icon set across the workspace and dashboard. |

---

## 3. System Architecture & Topology

Priora employs a **Four-Tier Architecture**:
1. **Client Presentation Tier (Browser / React 19):** Hosts the Three-Pane Workspace, Feed Lists, Conversation Reader, AI Decision Radar, Scheduled Outbox View, Daily Briefing Screen, and Automation Control Center.
2. **Next.js 16 Application Server Tier (Node.js Runtime):** Houses REST API routes (`/api/auth`, `/api/gmail/*`, `/api/ai/*`, `/api/calendar/*`, `/api/automation/*`) and core business services (`src/lib/*`).
3. **Data Persistence Tier (Neon Serverless PostgreSQL via Prisma ORM v7):** Houses 10 relational tables serving as the session store, 15-day plain-text email cache, AI extraction repository, outbox dispatch queue, and automation audit log.
4. **External Enterprise Cloud APIs:** Google OAuth 2.0 Identity Server, Gmail REST API v1, Google Calendar API v3, Groq LPU Inference Cloud, and Google Gemini 2.0 API.

### 3.1 Architectural Principles
- **Gmail as System of Record:** Priora does not maintain an independent, permanent email store. Any thread older than 15 days remains on Gmail.
- **Privacy First (Zero HTML/Binaries):** Inbound MIME structures are parsed, HTML is stripped, tracking pixels and embedded scripts are deleted, and binary attachments are discarded (preserving only filename and MIME type metadata).
- **Sub-400ms Real-Time Inference:** By running open-weights models on Groq's specialized LPUs, Priora minimizes latency, making AI decision radar updates feel instantaneous.
- **Concurrency & Concurrency Protection:** Scheduled dispatches utilize atomic SQL Compare-And-Swap (CAS) locking, guaranteeing zero double-sends in distributed serverless environments.

---

## 4. Relational Database Schema & Entity Dictionary

The database architecture is defined in `prisma/schema.prisma` and contains 10 verified models:

### 4.1 Models Summary
1. **`User` (`src/prisma/schema.prisma#L13-L30`):** Core user profile anchoring accounts, sessions, inboxes, and rules.
2. **`Session` (`#L33-L43`):** Better Auth server session store with secure tokens, IP address, and user agent metadata.
3. **`Account` (`#L46-L62`):** Better Auth OAuth store holding Google OAuth 2.0 tokens (`accessToken`, `refreshToken`, `idToken`, scopes).
4. **`Verification` (`#L65-L72`):** Auth token verification records.
5. **`GmailAccount` (`#L76-L94`):** Connected Gmail mailbox metadata, baseline `historyId`, and sync timestamps.
6. **`SyncState` (`#L97-L112`):** Ingestion engine telemetry, cursor tracker (`lastHistoryId`), status (`idle` | `syncing` | `error`), and error diagnostics.
7. **`Thread` (`#L115-L154`):** Aggregated conversation cache storing AI synthesis (`aiSummary`, `executiveBrief`, `keyDecisionRequired`, `urgencyScore`, `importanceScore`, `actionRequired`, `suggestedReply`, `keyInformation`, `aiInsights`, `recommendedAction`, `analyzedAt`).
8. **`Email` (`#L157-L185`):** Individual email message record storing sanitized `bodyText` (plain text only), headers, and attachment metadata.
9. **`Label` & `LabelOnThread` (`#L188-L214`):** Gmail system and user labels linked to threads via a Many-to-Many join model.
10. **`ScheduledEmail` (`#L217-L263`):** Asynchronous outbox queue featuring `scheduledAt` (UTC), `status` (`DRAFT`, `SCHEDULED`, `SENDING`, `SENT`, `FAILED`, `CANCELLED`), `idempotencyKey`, `lockWorkerId`, and `lockAcquiredAt`.
11. **`AutomationRule` (`#L266-L289`):** Declarative rule definitions with JSON `conditions` and `actions`.
12. **`AutomationLog` (`#L292-L308`):** Immutable audit trail recording automated actions, guardrail blocks (`BLOCKED_GUARDRAIL`), and status.

---

## 5. Authentication, Security & Google Workspace Integration

### 5.1 Authentication Flow (Better Auth)
- **Library:** `better-auth` v1.6.25 using Prisma adapter.
- **Provider:** Google OAuth 2.0 with offline access (`access_type: "offline"`, `prompt: "consent"`).
- **Granted Scopes:**
  - `openid`: OIDC identity.
  - `userinfo.email` & `userinfo.profile`: User identity.
  - `https://www.googleapis.com/auth/gmail.readonly`: Read messages and threads.
  - `https://www.googleapis.com/auth/gmail.send`: Send outgoing emails and replies.
  - `https://www.googleapis.com/auth/gmail.modify`: Modify labels, mark read/unread, archive.
  - `https://www.googleapis.com/auth/gmail.compose`: Manage email drafts.
- **Session Security:** Cryptographic session tokens stored in PostgreSQL and delivered via Secure, HTTP-only browser cookies.

### 5.2 Gmail Ingestion & Incremental Synchronization
- **Ingestion Entrypoint:** `src/lib/gmail-sync.ts` (`syncGmailAccount`).
- **Initial Sync:** Retrieves up to 50 active threads from the past 15 days via `users.threads.list`.
- **Incremental Sync:** Queries `users.history.list` starting at `SyncState.lastHistoryId`. Fetches only modified threads. If history has expired (HTTP 404), gracefully falls back to recent thread polling.
- **Sanitization Pipeline:** Message parts are recursively inspected; HTML is stripped; tracking pixels and scripts are dropped; only clean plain text is saved in `Email.bodyText`.

---

## 6. Artificial Intelligence Architecture & Inference Orchestration

### 6.1 Dual-Engine Strategy
- **Primary Engine:** **Groq LPU Cloud** executing `openai/gpt-oss-20b` (fallback candidates: `groq/compound-mini`, `qwen/qwen3.6-27b`, `qwen/qwen3.8-27b`). Sub-400ms inference ensures instant responsiveness.
- **Secondary Failover Engine:** **Google Gemini 2.0 API** (`@google/genai` v2.18.0) automatically engaged if Groq returns 429 rate limits or unrecoverable errors.
- **In-Memory Concurrency Mutex:** `activeAnalysisMap: Map<string, Promise<AISummary>>` in `AIService` guarantees that concurrent requests for the same thread share a single in-flight LLM call, preventing duplicate inference cost.

### 6.2 Prompt Engineering & Structured Extraction Schema
The model is instructed to output strictly parseable JSON conforming to the following structure:
```json
{
  "summary": "1-2 sentence overview",
  "executiveBrief": "2-sentence crisp executive briefing",
  "priority": "urgent | high | normal | low",
  "category": "action_required | deadline_today | vip | fyi | newsletter",
  "urgencyScore": 0-100,
  "importanceScore": 0-100,
  "actionRequired": true,
  "actionItems": ["item 1", "item 2"],
  "commitments": [
    {
      "id": "c1",
      "task": "Review vendor contract",
      "owner": "YOU | COUNTERPARTY | THIRD_PARTY",
      "deadlineType": "HARD_DEADLINE | RELATIVE | TENTATIVE",
      "deadlineText": "Friday 5pm",
      "confidenceScore": 95
    }
  ],
  "deadline": "Friday 5pm",
  "keyDecisionRequired": "Approval of revised SLA terms",
  "sentiment": "positive | neutral | urgent | frustrated | professional",
  "reason": "Clear explanation of assigned priority rating",
  "suggestedAction": "Sign agreement or schedule review call",
  "suggestedReply": "Draft response ready to review and send"
}
```

### 6.3 Context-Aware AI Reply Ghostwriter
- **Implementation:** `generateDraftWithGroq()` in `src/lib/groq.ts`.
- **Supported Tones:**
  - `concise`: Direct, succinct, minimal pleasantries.
  - `formal`: Professional, polished, elevated corporate tone.
  - `friendly`: Warm, natural, collaborative.
  - `direct_refusal`: Firm yet courteous declination with professional reasoning.
  - `request_call`: Suggests scheduling a short call to align on details.

---

## 7. Verified Feature Inventory

| Feature | Implementation Status | Primary Source File | Notes |
| :--- | :--- | :--- | :--- |
| **Google OAuth 2.0 Authentication** | **IMPLEMENTED** | `src/lib/auth.ts` | Better Auth with Google provider and PostgreSQL session store. |
| **Incremental Gmail Sync** | **IMPLEMENTED** | `src/lib/gmail-sync.ts` | Cursor-based sync using Gmail `historyId`. |
| **Three-Pane Workspace** | **IMPLEMENTED** | `src/components/inbox/three-pane-workspace.tsx` | High-density feed, reader, and AI decision radar layout. |
| **Explainable Priority Scoring** | **IMPLEMENTED** | `src/lib/groq.ts`, `src/lib/ai-service.ts` | Urgency (0–100) & Importance (0–100) with reasoning factors. |
| **Priority Explainability Popover** | **IMPLEMENTED** | `src/components/inbox/priority-explainability-popover.tsx` | Interactive UI widget explaining score logic. |
| **Daily Executive Briefing** | **IMPLEMENTED** | `src/app/(dashboard)/briefing/page.tsx` | Morning digest synthesizing top blockers and action items. |
| **Commitment & Deadline Extraction** | **IMPLEMENTED** | `src/lib/groq.ts` | Multi-party task and deadline extraction (`YOU` vs. `COUNTERPARTY`). |
| **AI Reply Ghostwriter** | **IMPLEMENTED** | `src/components/inbox/ai-draft-composer.tsx` | Reply drafting across 5 customizable tones. |
| **Scheduled Email CAS Outbox** | **IMPLEMENTED** | `src/lib/scheduled-email-service.ts` | Atomic row-locking outbox queue preventing duplicate dispatches. |
| **Scheduled Outbox View** | **IMPLEMENTED** | `src/components/inbox/scheduled-outbox-view.tsx` | Outbox management UI with cancellation and rescheduling. |
| **Calendar Free/Busy Availability** | **IMPLEMENTED** | `src/lib/calendar-service.ts` | Google Calendar API v3 integration checking open time slots. |
| **Email-to-Calendar Event Detection** | **IMPLEMENTED** | `src/components/inbox/event-suggestion-banner.tsx` | One-click Google Calendar meeting creation. |
| **Waiting-On Radar** | **IMPLEMENTED** | `src/lib/waiting-on-service.ts` | Tracks outgoing requests awaiting counterparty response. |
| **Executive Follow-Up Detection** | **IMPLEMENTED** | `src/lib/followup-service.ts` | Detects overdue responses needing executive follow-up. |
| **Relationship Context Intelligence** | **IMPLEMENTED** | `src/lib/relationship-service.ts` | Analyzes communication frequency and interaction history. |
| **Automation Rules & Guardrails** | **IMPLEMENTED** | `src/lib/automation-service.ts` | Declarative rules with kill switch, rate limits, and sentiment bailout. |
| **Automation Audit Trail** | **IMPLEMENTED** | `src/components/automation/automation-audit-log.tsx` | Immutable audit log table recording all automated executions. |
| **Focus & Productivity Insights** | **IMPLEMENTED** | `src/lib/insights-service.ts` | Analytics on response lag and focus time preservation. |
| **Gmail Webhooks (Cloud Pub/Sub)** | **PARTIALLY IMPLEMENTED**| `src/lib/gmail-watch.ts` | Webhook route exists; requires cloud domain verification for push. |
| **15-Day Data Retention Pruner** | **PARTIALLY IMPLEMENTED**| `src/lib/retention.ts` | Pruning function implemented; requires deployed standing cron runner. |
| **Vector Embeddings & Semantic Search**| **DESIGN ONLY** | `prisma/schema.prisma` | Schema defines `embedding`; active vector cosine indexing not wired. |

---

## 8. Complete API Endpoint Inventory

| Endpoint | Method | Purpose | Authentication | Source File |
| :--- | :--- | :--- | :--- | :--- |
| `/api/auth/[...all]` | ALL | Better Auth authentication handlers | Public / Session | `src/app/api/auth/[...all]/route.ts` |
| `/api/gmail/sync` | POST | Trigger mailbox synchronization | Required (Session) | `src/app/api/gmail/sync/route.ts` |
| `/api/gmail/threads` | GET | Query synchronized threads with filters | Required (Session) | `src/app/api/gmail/threads/route.ts` |
| `/api/gmail/send` | POST | Send an immediate email message | Required (Session) | `src/app/api/gmail/send/route.ts` |
| `/api/gmail/action` | POST | Execute thread action (archive, read, star) | Required (Session) | `src/app/api/gmail/action/route.ts` |
| `/api/gmail/schedule` | GET/POST/DELETE | Outbox CRUD for scheduled emails | Required (Session) | `src/app/api/gmail/schedule/route.ts` |
| `/api/gmail/schedule/process`| POST | Execute pending outbox dispatches (CAS) | Cron / Worker Auth | `src/app/api/gmail/schedule/process/route.ts` |
| `/api/ai/analyze` | POST | Analyze thread priority, brief, and tasks | Required (Session) | `src/app/api/ai/analyze/route.ts` |
| `/api/ai/briefing` | GET | Generate daily executive briefing | Required (Session) | `src/app/api/ai/briefing/route.ts` |
| `/api/ai/draft` | POST | Generate AI reply or new email draft | Required (Session) | `src/app/api/ai/draft/route.ts` |
| `/api/ai/waiting-on` | GET | Query pending counterparty dependencies | Required (Session) | `src/app/api/ai/waiting-on/route.ts` |
| `/api/ai/followups` | GET | Query overdue messages needing follow-up | Required (Session) | `src/app/api/ai/followups/route.ts` |
| `/api/ai/relationship-context`| GET | Query sender interaction analytics | Required (Session) | `src/app/api/ai/relationship-context/route.ts` |
| `/api/ai/insights` | GET | Query focus and productivity analytics | Required (Session) | `src/app/api/ai/insights/route.ts` |
| `/api/calendar/availability`| GET | Query free/busy slots from Google Calendar | Required (Session) | `src/app/api/calendar/availability/route.ts` |
| `/api/calendar/events` | POST | Create event on Google Calendar | Required (Session) | `src/app/api/calendar/events/route.ts` |
| `/api/automation/rules` | GET/POST | Query and create automation rules | Required (Session) | `src/app/api/automation/rules/route.ts` |
| `/api/automation/kill-switch`| POST | Toggle emergency automation kill switch | Required (Session) | `src/app/api/automation/kill-switch/route.ts` |
| `/api/automation/logs` | GET | Query immutable automation audit trail | Required (Session) | `src/app/api/automation/logs/route.ts` |
| `/api/webhooks/gmail` | POST | Google Cloud Pub/Sub push notification receiver | Webhook Token | `src/app/api/webhooks/gmail/route.ts` |

---

## 9. Architectural RFCs & Implementation Milestones

### 9.1 Architecture RFCs
- **RFC-001: Scheduled Email Architecture (`docs/architecture/rfc-001-scheduled-email-architecture.md`):** Specifies the atomic Compare-And-Swap (CAS) state machine (`SCHEDULED` -> `SENDING` -> `SENT`), worker lock lease timeouts, and idempotency key handling. **Status: FULLY IMPLEMENTED.**
- **RFC-002: Google Calendar OAuth and Security (`docs/architecture/rfc-002-google-calendar-oauth-and-security.md`):** Specifies incremental authorization for `calendar.freebusy` and `calendar.events`, token refreshment, and event conflict checking. **Status: FULLY IMPLEMENTED.**
- **RFC-003: Email Automation Rules Engine (`docs/architecture/rfc-003-email-automation-rules-engine.md`):** Specifies declarative rule conditions, actions, the 4 safety guardrails, and immutable audit logging. **Status: FULLY IMPLEMENTED.**
- **RFC-004: AI Analysis Lifecycle & Cache Invalidation (`docs/architecture/rfc-004-ai-analysis-lifecycle-and-cache-invalidation.md`):** Specifies delta re-analysis, in-memory mutex locking, token reduction via message compaction, and cache freshness rules. **Status: FULLY IMPLEMENTED.**

### 9.2 Implementation Milestones (from Git Commit History)
- **Milestone 1 (Foundations & Inbox Redesign):** Transition from mock prototypes to Neon PostgreSQL and Better Auth; three-pane workspace implementation.
- **Milestone 2 (Scheduled Email Engine - Issues #1–#4):** Implemented `ScheduledEmail` Prisma model, CAS dispatch runner, scheduled send popover, and outbox UI.
- **Milestone 3 (Calendar & Scheduling Intelligence - Issues #5–#8):** Google Calendar OAuth integration, free/busy query service, and email-to-calendar event suggestion banner.
- **Milestone 4 (Enterprise Automation & Safety Guardrails - Issues #9–#12):** Automation rules engine, 4-tier guardrails (kill switch, rate limits, loop detection, sentiment bailout), and audit logs.
- **Milestone 5 (Executive Intelligence & Attention Radar - Issues #13–#20):** Multi-party commitment extraction, relationship context intelligence, explainable priority scoring, waiting-on radar, daily executive briefing, and productivity insights.

---

## 10. Security, Privacy & Enterprise Safeguards

1. **OAuth 2.0 Token Isolation:** Google tokens are encrypted and stored in PostgreSQL; refreshed automatically upon expiration; never transmitted to client browsers.
2. **Text-Only Ingestion Privacy:** Discards raw HTML bodies, tracking pixels, and binary attachments. Prevents database bloat and eliminates malicious script injection.
3. **Emergency Automation Kill Switch:** Provides instant one-click termination of all background email automation rules.
4. **Sentiment Bailout Filter:** Prevents automated auto-replies to emails exhibiting angry, frustrated, or escalated tone.
5. **Atomic CAS Row Locking:** Prevents duplicate email delivery across serverless instances during scheduled sends.
6. **No Mock Data in Production Logic:** All production services query active PostgreSQL databases or live external APIs.

---

## 11. Testing & Validation Summary

- **Testing Strategy:** Validated via static TypeScript 5 type checking, production bundling (`npm run build`), database schema validation (`prisma validate`), and live browser testing against real Google Workspace inboxes.
- **Test Matrix:** 12 verified test cases (TC-01 through TC-12) confirming authentication, ingestion, priority scoring, briefings, ghostwriting, scheduled sending, calendar intelligence, automation guardrails, and insights.
- **Benchmarking Disclosure:** No formal synthetic public benchmark was conducted. Performance figures (such as sub-400ms inference) represent internal engineering observations and must be described as such in academic reports.

---

## 12. Conclusion & Academic Value

Priora demonstrates that the solution to email overload is **not more summarization**, but **intelligent attention management**. By combining a privacy-preserving rolling working dataset, sub-second Groq LPU inference, transparent explainability, atomic scheduled dispatching, and enterprise-grade safety guardrails, Priora provides a complete, modern blueprint for next-generation executive productivity software.
