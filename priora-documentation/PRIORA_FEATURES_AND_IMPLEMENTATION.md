# Priora Feature Inventory & Implementation Status

## 1. Feature Classification Standard

Every capability within Priora has been audited against the physical repository source files. Features are classified strictly using the following four-tier criteria:

- **IMPLEMENTED:** Fully realized in code, backed by functional API routes, database models, frontend interfaces, and verifiable business logic.
- **PARTIALLY IMPLEMENTED:** Functional in backend services or API routes with partial UI wiring, or UI exists with simulated/mock fallbacks under specific conditions.
- **DESIGN ONLY:** Documented in architectural RFCs or present as database schema placeholders without active end-to-end execution logic.
- **NOT IMPLEMENTED:** Discussed as future roadmap items or conceptual aspirations with no corresponding repository code.

---

## 2. Exhaustive Feature Matrix

| # | Feature Name | Status | Primary Source Files | Primary API Routes |
| :- | :--- | :--- | :--- | :--- |
| 1 | **Google OAuth 2.0 & Session Management** | **IMPLEMENTED** | `src/lib/auth.ts`, `src/lib/auth-client.ts` | `/api/auth/[...all]` |
| 2 | **Gmail Ingestion & Incremental Sync Engine** | **IMPLEMENTED** | `src/lib/gmail-sync.ts`, `src/lib/gmail-service.ts` | `/api/gmail/sync`, `/api/gmail/threads` |
| 3 | **Three-Pane Executive Inbox Workspace** | **IMPLEMENTED** | `src/components/inbox/three-pane-workspace.tsx` | N/A (Frontend Orchestrator) |
| 4 | **Thread Conversation Reader & Actions** | **IMPLEMENTED** | `src/components/inbox/thread-reader.tsx` | `/api/gmail/action` |
| 5 | **Explainable Priority Scoring & Urgency Detection** | **IMPLEMENTED** | `src/lib/groq.ts`, `src/lib/ai-service.ts` | `/api/ai/analyze` |
| 6 | **Priority Explainability Popover** | **IMPLEMENTED** | `src/components/inbox/priority-explainability-popover.tsx` | N/A (Client Component) |
| 7 | **Daily Executive Briefing & Decision Agenda** | **IMPLEMENTED** | `src/app/(dashboard)/briefing/page.tsx`, `src/lib/ai-service.ts` | `/api/ai/briefing` |
| 8 | **Multi-Party Commitment & Deadline Extraction** | **IMPLEMENTED** | `src/lib/groq.ts`, `src/types/ai.ts` | `/api/ai/analyze` |
| 9 | **Context-Aware AI Reply Ghostwriter** | **IMPLEMENTED** | `src/components/inbox/ai-draft-composer.tsx`, `src/lib/groq.ts` | `/api/ai/draft` |
| 10 | **New Standalone Email Composition with AI** | **IMPLEMENTED** | `src/components/inbox/compose-modal.tsx`, `src/lib/groq.ts` | `/api/gmail/send`, `/api/ai/draft` |
| 11 | **Scheduled Send with CAS Atomic Outbox** | **IMPLEMENTED** | `src/lib/scheduled-email-service.ts`, `src/components/inbox/scheduled-send-popover.tsx` | `/api/gmail/schedule`, `/api/gmail/schedule/process` |
| 12 | **Scheduled Outbox Management View** | **IMPLEMENTED** | `src/components/inbox/scheduled-outbox-view.tsx` | `/api/gmail/schedule` |
| 13 | **Google Calendar Free/Busy Availability** | **IMPLEMENTED** | `src/lib/calendar-service.ts` | `/api/calendar/availability` |
| 14 | **Email-to-Calendar Event Detection & One-Click Suggest** | **IMPLEMENTED** | `src/components/inbox/event-suggestion-banner.tsx`, `src/lib/calendar-service.ts` | `/api/calendar/events` |
| 15 | **Waiting-On Radar & Dependency Tracker** | **IMPLEMENTED** | `src/lib/waiting-on-service.ts`, `src/components/dashboard/waiting-on-radar.tsx` | `/api/ai/waiting-on` |
| 16 | **Executive Follow-Up & Overdue Response Detection** | **IMPLEMENTED** | `src/lib/followup-service.ts`, `src/components/inbox/followup-triage-card.tsx` | `/api/ai/followups` |
| 17 | **Relationship & Interaction Context Intelligence** | **IMPLEMENTED** | `src/lib/relationship-service.ts`, `src/components/inbox/relationship-context-card.tsx` | `/api/ai/relationship-context` |
| 18 | **Email Automation Rules Engine with Guardrails** | **IMPLEMENTED** | `src/lib/automation-service.ts` | `/api/automation/rules` |
| 19 | **Automation Audit Trail & Emergency Kill Switch** | **IMPLEMENTED** | `src/components/automation/automation-audit-log.tsx` | `/api/automation/logs`, `/api/automation/kill-switch` |
| 20 | **Privacy-Preserving Focus & Productivity Insights** | **IMPLEMENTED** | `src/lib/insights-service.ts`, `src/app/(dashboard)/insights/page.tsx` | `/api/ai/insights` |
| 21 | **Client-Side SWR & In-Memory Analysis Cache** | **IMPLEMENTED** | `src/lib/client-cache.ts`, `src/lib/ai-service.ts` | In-memory & LocalStorage |
| 22 | **Gmail Webhook & Pub/Sub Push Ingestion** | **PARTIALLY IMPLEMENTED** | `src/lib/gmail-watch.ts`, `src/app/api/webhooks/gmail/route.ts` | `/api/webhooks/gmail` |
| 23 | **Vector Embeddings & Semantic Search** | **DESIGN ONLY** | `prisma/schema.prisma` (`Thread.embedding`, `Email.embedding`) | N/A (Schema placeholder) |
| 24 | **Automated 15-Day Data Retention Pruner** | **PARTIALLY IMPLEMENTED** | `src/lib/retention.ts` | Library function exists; no standing cron runner |

---

## 3. Detailed Feature Specifications

### 3.1 Google OAuth 2.0 & Session Management
- **Status:** **IMPLEMENTED**
- **Purpose:** Secure executive authentication and granular authorization for Google Workspace services.
- **Problem Addressed:** Replaces fragile credential storage with enterprise OAuth 2.0 and automated session cookie security.
- **User-Facing Behavior:** Executive clicks "Sign in with Google" on `/login`, is directed to Google's consent portal requesting Gmail read/send/modify scopes, and is redirected back into the workspace session.
- **Technical Implementation:** Uses Better Auth (`v1.6.25`) with PostgreSQL adapter. Tokens (`accessToken`, `refreshToken`, `idToken`) and expiration timestamps are stored in the `Account` model. Sessions are validated on incoming requests using HTTP-only cookies.
- **Source Files:**
  - `src/lib/auth.ts`: Better Auth instance and Google provider setup.
  - `src/lib/auth-client.ts`: React client authentication bindings.
  - `src/app/(auth)/login/page.tsx`: Authentication screen.
- **API Endpoints:** `/api/auth/[...all]`
- **Database Interactions:** Reads/writes `User`, `Session`, and `Account` tables.
- **Limitations:** Requires active network connectivity to Google's OAuth endpoints; offline access relies on valid `refreshToken`.

---

### 3.2 Gmail Ingestion & Incremental Synchronization
- **Status:** **IMPLEMENTED**
- **Purpose:** Ingests active communications and keeps Priora in continuous synchronization with remote Gmail servers.
- **Problem Addressed:** Eliminates manual inbox polling and ensures updates made on mobile or desktop clients propagate into Priora.
- **User-Facing Behavior:** Inbox synchronizes automatically on page load or on-demand via the "Sync" button. Progress indicators show sync state.
- **Technical Implementation:**
  - Initial sync pulls up to 50 threads from the last 15 days via `users.threads.list`.
  - Incremental sync queries `users.history.list` using `lastHistoryId`.
  - Content sanitization strips HTML tags, tracking pixels, scripts, and binary attachments. Stores clean plain-text in `Email.bodyText`.
- **Source Files:**
  - `src/lib/gmail-sync.ts`: Core sync orchestration.
  - `src/lib/gmail-service.ts`: Low-level Gmail REST API wrapper.
  - `src/app/api/gmail/sync/route.ts`: Sync trigger endpoint.
- **API Endpoints:** `POST /api/gmail/sync`, `GET /api/gmail/threads`
- **Database Interactions:** Upserts `GmailAccount`, `SyncState`, `Thread`, `Email`, `Label`, and `LabelOnThread`.
- **Limitations:** Synchronizes only the active 15-day rolling working dataset; historical archives beyond 15 days remain on Gmail servers.

---

### 3.3 Three-Pane Executive Inbox Workspace
- **Status:** **IMPLEMENTED**
- **Purpose:** High-efficiency attention-management interface allowing simultaneous viewing of triage feeds, conversation history, and AI decision support.
- **Problem Addressed:** Traditional email clients force constant context switching between list views and separate email reader pages.
- **User-Facing Behavior:**
  - **Left Pane:** Filter feeds (All, Urgent Priority, Action Required, Waiting On, Scheduled).
  - **Center Pane:** Full thread conversation reader with expandable message history and inline draft composer.
  - **Right Pane:** AI Intelligence Radar containing executive briefing, key decisions, urgency signals, and one-click calendar actions.
- **Technical Implementation:** Built with React 19 components using responsive grid/flexbox layouts and Tailwind CSS v4 design tokens.
- **Source Files:**
  - `src/components/inbox/three-pane-workspace.tsx`: Master workspace orchestrator.
  - `src/components/inbox/thread-feed-list.tsx`: Triage feed list.
  - `src/components/inbox/thread-reader.tsx`: Message reader.
- **Database Interactions:** Queries `Thread` and `Email` models with related labels.
- **Limitations:** Optimized for desktop/tablet screens; narrow mobile screens adapt via stacked tabs.

---

### 3.4 Explainable Priority Scoring & Urgency Detection
- **Status:** **IMPLEMENTED**
- **Purpose:** Evaluates emails against executive attention criteria to assign quantitative priority ratings with explainable rationale.
- **Problem Addressed:** Prevents critical business messages from being buried under high-volume low-importance communications.
- **User-Facing Behavior:** Threads display priority badges (`Urgent`, `High`, `Normal`, `Low`) and numerical scores (0–100). Clicking a badge opens an explainability popover explaining the exact reasoning behind the rating.
- **Technical Implementation:**
  - Passes thread subject and recent messages (compacted to 500 chars) to Groq LPU (`openai/gpt-oss-20b`).
  - Instructs model to output structured JSON conforming to `GeminiEmailAnalysis`.
  - Normalizes `urgencyScore` (0–100), `importanceScore` (0–100), `priority`, and `category`.
  - Caches results in the PostgreSQL `Thread` model to avoid repeated LLM calls.
- **Source Files:**
  - `src/lib/groq.ts`: Groq prompt engineering and schema validation.
  - `src/lib/ai-service.ts`: Mutex locking, cache management, and database persistence.
  - `src/components/inbox/priority-explainability-popover.tsx`: UI explanation widget.
- **API Endpoints:** `POST /api/ai/analyze`
- **Database Interactions:** Updates `Thread` fields (`priority`, `category`, `urgencyScore`, `importanceScore`, `aiInsights`, `analyzedAt`).
- **Limitations:** Priority scores reflect context present in the active thread; external interpersonal context is estimated from communication history.

---

### 3.5 Daily Executive Briefing & Decision Agenda
- **Status:** **IMPLEMENTED**
- **Purpose:** Synthesizes the entire inbox state into a morning executive intelligence digest.
- **Problem Addressed:** Relieves executives from having to scan dozens of unread threads every morning to discover what needs immediate decisions.
- **User-Facing Behavior:** Displays a top-level briefing card summarizing active priorities, count of urgent items, count of pending responses, and a curated list of top action items.
- **Technical Implementation:** Server function aggregates all non-archived threads from the local database, filters high-urgency items (`urgencyScore >= 75` or `priority = 'urgent'`), and synthesizes an executive decision agenda.
- **Source Files:**
  - `src/app/(dashboard)/briefing/page.tsx`: Dedicated executive briefing screen.
  - `src/components/dashboard/briefing-banner.tsx`: Reusable briefing banner widget.
  - `src/lib/ai-service.ts`: `AIService.getExecutiveBriefing()`.
- **API Endpoints:** `GET /api/ai/briefing`
- **Database Interactions:** Reads `Thread` records filtered by `isArchived: false`.
- **Limitations:** Dependent on threads synchronized in the local working dataset.

---

### 3.6 Multi-Party Commitment & Deadline Extraction
- **Status:** **IMPLEMENTED**
- **Purpose:** Identifies contractual, operational, and interpersonal commitments made across email conversations.
- **Problem Addressed:** Eliminates forgotten promises and missed deadlines buried inside long conversation threads.
- **User-Facing Behavior:** Shows an explicit "Commitments & Deadlines" card inside the thread reader, highlighting who owes what (YOU vs. COUNTERPARTY), deadline type (HARD vs. RELATIVE), and extracted due dates.
- **Technical Implementation:** The Groq prompt schema includes a `commitments` array containing `task`, `owner` (`YOU` | `COUNTERPARTY` | `THIRD_PARTY`), `deadlineType`, and `confidenceScore`. Parsed commitments are displayed with status toggles.
- **Source Files:**
  - `src/lib/groq.ts`: Commitment schema and normalization.
  - `src/types/ai.ts`: `CommitmentItem` TypeScript interface.
  - `src/components/inbox/ai-summary-banner.tsx`: UI rendering.
- **API Endpoints:** `POST /api/ai/analyze`
- **Database Interactions:** Persisted in `Thread.keyInformation` JSON column.
- **Limitations:** Extraction accuracy relies on clear linguistic formulation in email text.

---

### 3.7 Context-Aware AI Reply Ghostwriter
- **Status:** **IMPLEMENTED**
- **Purpose:** Generates professional, context-grounded email replies in seconds based on executive intent.
- **Problem Addressed:** Eliminates repetitive drafting time and reduces cognitive load during email triage.
- **User-Facing Behavior:** User clicks "Draft with AI" inside a thread. Selects a tone (`Concise`, `Formal`, `Friendly`, `Direct Refusal`, `Request Call`) and enters optional custom bullet points. The AI produces a draft that can be edited, scheduled, or sent immediately.
- **Technical Implementation:**
  - Calls `generateDraftWithGroq()` passing conversation context and requested tone modifier.
  - Returns `draftText` and `intentStrategy` describing the strategic angle of the response.
- **Source Files:**
  - `src/components/inbox/ai-draft-composer.tsx`: Interactive drafting component.
  - `src/lib/groq.ts`: `generateDraftWithGroq()`.
- **API Endpoints:** `POST /api/ai/draft`
- **Database Interactions:** None directly; generated drafts populate the compose UI state.
- **Limitations:** User review is required prior to sending; does not send automatically unless configured in Automation Rules.

---

### 3.8 Scheduled Send Engine with CAS Concurrency & Outbox
- **Status:** **IMPLEMENTED**
- **Purpose:** Allows users to schedule outgoing messages or replies for future delivery with atomic reliability.
- **Problem Addressed:** Prevents accidental early sends, supports out-of-hours executive drafting, and avoids worker race conditions in serverless deployments.
- **User-Facing Behavior:**
  - User clicks the schedule dropdown in the composer, selects a preset (e.g., "Tomorrow at 8:00 AM", "Monday at 9:00 AM") or custom date/time.
  - Message enters the "Scheduled Outbox" view where it can be reviewed, edited, rescheduled, or cancelled before delivery.
- **Technical Implementation:**
  - Persists record in `ScheduledEmail` table with status `SCHEDULED`, UTC `scheduledAt`, and client `idempotencyKey`.
  - Processing endpoint (`/api/gmail/schedule/process`) executes atomic row locking using Compare-And-Swap:
    ```sql
    UPDATE "ScheduledEmail"
    SET "status" = 'SENDING', "lockWorkerId" = $1, "lockAcquiredAt" = NOW()
    WHERE "id" = $2 AND "status" = 'SCHEDULED' AND ("lockWorkerId" IS NULL OR "lockAcquiredAt" < NOW() - INTERVAL '5 minutes')
    ```
  - Upon successful dispatch via Gmail API, status transitions to `SENT`, updating `sentGmailMessageId` and `sentAt`.
- **Source Files:**
  - `src/lib/scheduled-email-service.ts`: CAS state machine and dispatch runner.
  - `src/components/inbox/scheduled-send-popover.tsx`: Timezone-aware schedule picker.
  - `src/components/inbox/scheduled-outbox-view.tsx`: Outbox management UI.
- **API Endpoints:** `POST /api/gmail/schedule`, `GET /api/gmail/schedule`, `DELETE /api/gmail/schedule`, `POST /api/gmail/schedule/process`
- **Database Interactions:** Full CRUD on `ScheduledEmail` model.
- **Limitations:** Scheduled dispatches require a trigger invocation (e.g. periodic ping to `/api/gmail/schedule/process` or cron trigger).

---

### 3.9 Email-to-Calendar Event Detection & Free/Busy Intelligence
- **Status:** **IMPLEMENTED**
- **Purpose:** Automatically detects meeting proposals within emails and generates one-click calendar events grounded in actual executive availability.
- **Problem Addressed:** Eliminates tedious manual toggling between email clients and calendar apps to check open time slots.
- **User-Facing Behavior:** When viewing a thread discussing a meeting, an "Event Suggestion" banner displays proposed times, checks the user's Google Calendar for conflicts, and provides a "Create Event" button.
- **Technical Implementation:**
  - Ingests calendar availability via Google Calendar API v3 (`freeBusy.query`).
  - Identifies proposed dates/times via AI context analysis.
  - Compares meeting requests against busy blocks to flag conflicts or recommend open windows.
- **Source Files:**
  - `src/lib/calendar-service.ts`: Calendar API integration and free/busy queries.
  - `src/components/inbox/event-suggestion-banner.tsx`: Meeting suggestion widget.
- **API Endpoints:** `GET /api/calendar/availability`, `POST /api/calendar/events`
- **Database Interactions:** None; queries Google Calendar API dynamically using executive OAuth tokens.
- **Limitations:** Requires user to grant Google Calendar OAuth scope.

---

### 3.10 Waiting-On Radar & Dependency Tracker
- **Status:** **IMPLEMENTED**
- **Purpose:** Tracks external counterparties who owe responses or deliverables to the executive.
- **Problem Addressed:** Prevents critical business initiatives from stalling due to unmonitored vendor, client, or team dependencies.
- **User-Facing Behavior:** Dedicated dashboard widget lists all outgoing requests where no response has been received within expected timeframes, showing days elapsed and counterparty details.
- **Technical Implementation:** Analyzes sent emails and thread history to identify unanswered questions or pending deliverables.
- **Source Files:**
  - `src/lib/waiting-on-service.ts`: Dependency analysis logic.
  - `src/components/dashboard/waiting-on-radar.tsx`: Dashboard radar component.
- **API Endpoints:** `GET /api/ai/waiting-on`
- **Database Interactions:** Queries `Thread` and `Email` records where `fromEmail` matches user and `lastMessageAt` exceeds threshold without subsequent reply.
- **Limitations:** Relies on message chronology and text patterns; does not track out-of-band communication (e.g. phone calls, Slack).

---

### 3.11 Email Automation Rules Engine with Multi-Layer Guardrails
- **Status:** **IMPLEMENTED**
- **Purpose:** Executes automated workflows (e.g. auto-drafting, tagging VIPs, auto-routing) with enterprise safety controls.
- **Problem Addressed:** Traditional email rules lack intelligence; unconstrained AI automation risks sending embarrassing or incorrect replies.
- **User-Facing Behavior:** User configures rules with conditions (sender, subject keywords, priority) and actions (generate draft, apply label, auto-send). All executions are logged in an immutable audit trail.
- **Technical Implementation:**
  - Evaluates rules during sync in priority order.
  - **Enforces 4 Safety Guardrails:**
    1. **Emergency Kill Switch:** Global kill switch halts all automation immediately.
    2. **Rate Limiting:** Max 5 automated sends per hour per user.
    3. **Loop Prevention:** Blocks `no-reply`, mailer-daemons, and auto-responders.
    4. **Sentiment Bailout:** If an email is angry, hostile, or escalated, auto-send is aborted and flagged for manual executive review.
- **Source Files:**
  - `src/lib/automation-service.ts`: Rules evaluator and guardrails engine.
  - `src/app/(dashboard)/automation/page.tsx`: Rules management UI.
  - `src/components/automation/automation-audit-log.tsx`: Audit trail viewer.
- **API Endpoints:** `GET /api/automation/rules`, `POST /api/automation/rules`, `POST /api/automation/kill-switch`, `GET /api/automation/logs`
- **Database Interactions:** Reads/writes `AutomationRule` and `AutomationLog` models.
- **Limitations:** Auto-send action is disabled by default; requires explicit user rule activation.

---

### 3.12 Privacy-Preserving Communication & Productivity Insights
- **Status:** **IMPLEMENTED**
- **Purpose:** Delivers analytics on executive communication patterns, email response times, and focus time preservation.
- **Problem Addressed:** Executives lack visibility into how email volume impacts deep work and organizational responsiveness.
- **User-Facing Behavior:** Dedicated `/insights` page displays response lag distribution, top communication contacts, priority volume breakdown, and time saved by AI synthesis.
- **Technical Implementation:** Aggregates metadata across synchronized threads and messages. Evaluates interaction timestamps to compute average turnaround times without exposing email body contents.
- **Source Files:**
  - `src/lib/insights-service.ts`: Metrics calculation service.
  - `src/app/(dashboard)/insights/page.tsx`: Insights dashboard screen.
  - `src/components/dashboard/productivity-insights-view.tsx`: Charting and visualization component.
- **API Endpoints:** `GET /api/ai/insights`
- **Database Interactions:** Reads `Thread` and `Email` timestamps and sender metadata.
- **Limitations:** Reflects metrics within the 15-day working dataset.

---

### 3.13 Partially Implemented & Design-Only Features

#### Gmail Webhook & Pub/Sub Push Ingestion
- **Status:** **PARTIALLY IMPLEMENTED**
- **Repository Evidence:** `src/lib/gmail-watch.ts` contains `setupGmailWatch()` to invoke `users.watch`. `src/app/api/webhooks/gmail/route.ts` exists to receive push notifications.
- **Current Limitation:** Cloud Pub/Sub topic subscription and Google Cloud project webhook endpoints require production hosting and domain verification; local development uses active polling via `/api/gmail/sync`.

#### Automated 15-Day Data Retention Pruner
- **Status:** **PARTIALLY IMPLEMENTED**
- **Repository Evidence:** `src/lib/retention.ts` defines `pruneOldEmailCache()` which executes Prisma batch deletes for threads older than 15 days.
- **Current Limitation:** The pruning function is implemented and testable, but lacks a deployed standing cron job runner in local development.

#### Vector Embeddings & Semantic Search
- **Status:** **DESIGN ONLY**
- **Repository Evidence:** `prisma/schema.prisma` defines `embedding String? @db.Text` on both `Thread` and `Email` models.
- **Current Limitation:** No active vector generation (e.g. via text-embedding-004) or vector cosine search index is currently wired in API routes. Search uses Prisma text matching.
