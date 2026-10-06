# Priora System Architecture & Technical Workflows

## 1. High-Level Architectural Overview

Priora is an enterprise-grade AI executive email assistant designed to transition users from **chronological triage** to **intent-driven attention management**. The system is built on a modern full-stack TypeScript architecture utilizing **Next.js 16 (App Router)**, **React 19**, **Better Auth**, **Prisma ORM v7**, and **Neon Serverless PostgreSQL**, coupled with high-speed LLM inference provided by **Groq LPU** (with **Google Gemini** integration fallback).

### 1.1 Architectural Pillars
1. **Source of Truth Principle:** Remote Gmail infrastructure remains the definitive system of record. Priora never attempts full mailbox replication; it maintains a high-velocity, rolling 15-day plain-text cache for active conversations.
2. **Executive Privacy by Design:** The ingestion pipeline strips raw HTML bodies, tracking pixels, scripts, and binary attachments. Only sanitized plain-text message bodies and attachment metadata are stored.
3. **Sub-Second Intelligence Delivery:** To provide an instantaneous executive experience, Priora pairs Groq's Language Processing Unit (LPU) running low-latency open-weights models (`openai/gpt-oss-20b`, `groq/compound-mini`) with a persisted database cache layer.
4. **Resilient Concurrency & Concurrency Safety:** Asynchronous outbox dispatching and automation rules utilize Compare-And-Swap (CAS) row locking and multi-tiered guardrails to prevent duplicate sends or runaway automation loops.

---

## 2. System Architecture Diagram

```mermaid
graph TB
    subgraph ClientLayer ["Client Presentation Layer (Browser / React 19)"]
        UI_Nav["Sidebar & Navigation Hub"]
        UI_Workspace["Three-Pane Inbox Workspace\n(Feed | Reader | Intelligence)"]
        UI_Dashboard["Executive Dashboard & Briefing"]
        UI_Automation["Automation Rules & Audit Center"]
        UI_Cache["Client-Side Cache & SWR / Optimistic UI"]
    end

    subgraph AppRouterLayer ["Next.js 16 Application Server (Node.js Runtime)"]
        subgraph Routes ["Server Routes & Pages"]
            Page_Inbox["/(dashboard)/inbox"]
            Page_Dashboard["/(dashboard)/dashboard"]
            Page_Briefing["/(dashboard)/briefing"]
            Page_Insights["/(dashboard)/insights"]
            Page_Automation["/(dashboard)/automation"]
        end

        subgraph APILayer ["REST & Serverless API Routes (/api)"]
            API_Auth["/api/auth/[...all] (Better Auth)"]
            API_Sync["/api/gmail/sync & /api/gmail/threads"]
            API_Send["/api/gmail/send & /api/gmail/action"]
            API_Schedule["/api/gmail/schedule & /api/gmail/schedule/process"]
            API_AI["/api/ai/analyze, /api/ai/briefing, /api/ai/draft"]
            API_Automation["/api/automation/rules & /api/automation/kill-switch"]
            API_Calendar["/api/calendar/availability & /api/calendar/events"]
        end

        subgraph ServiceLayer ["Core Business Services (src/lib)"]
            Svc_Auth["Auth Service (Better Auth / Google OAuth)"]
            Svc_GmailSync["Gmail Sync Engine (Incremental historyId)"]
            Svc_Email["Email Service (MIME Generation & Dispatch)"]
            Svc_Schedule["Scheduled Email Service (CAS State Machine)"]
            Svc_AI["AI Orchestrator (AIService / Dual-Engine)"]
            Svc_Automation["Automation Rules Engine & Guardrails"]
            Svc_Calendar["Calendar Free/Busy & Suggestion Service"]
            Svc_Insights["Productivity & Relationship Intelligence"]
        end
    end

    subgraph DataLayer ["Data & State Persistence Layer"]
        PrismaClient["Prisma ORM v7 Client (@prisma/adapter-pg)"]
        NeonDB[("Neon Serverless PostgreSQL\n- User & OAuth Tokens\n- 15-Day Email Text Cache\n- AI Synthesis & Scores\n- Outbox & Audit Logs")]
    end

    subgraph ExternalServices ["External Enterprise API Services"]
        Google_OAuth["Google Identity & OAuth 2.0 Provider"]
        Google_Gmail["Gmail REST API v1\n(Messages, Threads, History, Labels)"]
        Google_Cal["Google Calendar API v3\n(Free/Busy Availability)"]
        Groq_API["Groq LPU Inference Cloud\n(openai/gpt-oss-20b, compound-mini)"]
        Gemini_API["Google Gemini 2.0 API\n(Secondary Fallback Engine)"]
    end

    %% Interactions
    ClientLayer -->|HTTPS / Fetch / SWR| APILayer
    APILayer --> ServiceLayer
    ServiceLayer --> PrismaClient
    PrismaClient --> NeonDB

    Svc_Auth --> Google_OAuth
    Svc_GmailSync --> Google_Gmail
    Svc_Email --> Google_Gmail
    Svc_Calendar --> Google_Cal
    Svc_AI --> Groq_API
    Svc_AI -.->|Failover / Fallback| Gemini_API
```

---

## 3. Core Technical Workflows & Sequence Diagrams

### 3.1 Authentication & Authorization Flow

Priora employs **Better Auth v1.6.25** configured with a Google OAuth 2.0 social provider and Prisma database adapter.

#### OAuth Scopes Requested:
- `openid`: Standard OpenID Connect identification.
- `https://www.googleapis.com/auth/userinfo.email`: Read primary email address.
- `https://www.googleapis.com/auth/userinfo.profile`: Read profile name and avatar.
- `https://www.googleapis.com/auth/gmail.readonly`: Ingest messages and threads.
- `https://www.googleapis.com/auth/gmail.send`: Dispatch replies and scheduled emails.
- `https://www.googleapis.com/auth/gmail.modify`: Mark read/unread, archive, and apply labels.
- `https://www.googleapis.com/auth/gmail.compose`: Create and manage drafts.

```mermaid
sequenceDiagram
    autonumber
    actor Executive as Executive User
    participant Browser as Client Browser
    participant BetterAuth as Next.js API (/api/auth)
    participant GoogleAuth as Google OAuth 2.0 Server
    participant DB as Neon PostgreSQL (Prisma)

    Executive->>Browser: Clicks "Sign in with Google"
    Browser->>BetterAuth: Initiates sign-in (/api/auth/sign-in/social?provider=google)
    BetterAuth->>GoogleAuth: Redirects with Client ID, requested Gmail/Calendar scopes, access_type=offline, prompt=consent
    GoogleAuth->>Executive: Displays Google Consent Screen (Gmail Read/Send/Modify Scopes)
    Executive->>GoogleAuth: Approves requested permissions
    GoogleAuth->>BetterAuth: Redirects to /api/auth/callback/google with authorization code
    BetterAuth->>GoogleAuth: Exchanges authorization code for Access Token, Refresh Token, & ID Token
    GoogleAuth-->>BetterAuth: Returns OAuth tokens & token expiration timestamps
    BetterAuth->>DB: Upserts User record (email, name, image)
    BetterAuth->>DB: Persists tokens into Account model (encrypted accessToken, refreshToken, scopes)
    BetterAuth->>DB: Generates cryptographic Session record (token, expiresAt)
    BetterAuth-->>Browser: Sets HTTP-only, Secure Session Cookie
    Browser->>Browser: Redirects to /inbox or /onboarding
```

---

### 3.2 Gmail Ingestion & Synchronization Workflow

Priora implements an intelligent, cursor-based synchronization pipeline:
1. **Initial Sync:** Ingests recent active threads (up to 50 threads / 15-day window).
2. **Incremental Sync:** Leverages Gmail API's `users.history.list` using `lastHistoryId`. Only threads with new messages or label modifications are processed.
3. **Privacy Sanitization:** Extracts MIME message parts, isolates `text/plain` content, strips tracking images and HTML scripts, and skips attachment binaries.

```mermaid
sequenceDiagram
    autonumber
    participant UI as Inbox Workspace UI
    participant SyncAPI as Next.js /api/gmail/sync
    participant SyncSvc as GmailSync Engine (src/lib/gmail-sync.ts)
    participant DB as Neon PostgreSQL (Prisma)
    participant Gmail as Google Gmail REST API v1

    UI->>SyncAPI: POST /api/gmail/sync (trigger sync or poll)
    SyncAPI->>SyncSvc: syncGmailAccount(userId)
    SyncSvc->>DB: Load GmailAccount & SyncState records
    
    alt Incremental Sync (lastHistoryId exists)
        SyncSvc->>Gmail: GET /gmail/v1/users/me/history?startHistoryId={lastHistoryId}
        alt History valid & records returned
            Gmail-->>SyncSvc: Returns history records (messagesAdded, labelsAdded)
            SyncSvc->>SyncSvc: Extract modified thread IDs
        else HistoryId expired or 404
            SyncSvc->>Gmail: Fallback: Fetch recent threads list (maxResults=50)
            Gmail-->>SyncSvc: Returns list of thread summaries
        end
    else Initial Sync (No historyId)
        SyncSvc->>Gmail: GET /gmail/v1/users/me/threads?maxResults=50&q="newer_than:15d"
        Gmail-->>SyncSvc: Returns thread IDs list
    end

    loop For each thread ID
        SyncSvc->>Gmail: GET /gmail/v1/users/me/threads/{threadId}?format=full
        Gmail-->>SyncSvc: Returns full thread payload with messages & MIME parts
        SyncSvc->>SyncSvc: Parse headers, sanitize plain text body, extract attachment metadata
        SyncSvc->>DB: Upsert Thread record (gmailThreadId, subject, snippet, isUnread)
        SyncSvc->>DB: Upsert Email records (gmailId, from, to, bodyText, internalDate)
    end

    SyncSvc->>DB: Update SyncState (lastHistoryId, status="idle", lastSyncedAt=NOW())
    SyncSvc-->>SyncAPI: Return sync summary (threadsProcessed, newCount)
    SyncAPI-->>UI: Return 200 OK & update feed
```

---

### 3.3 AI Analysis Pipeline & Dual-Engine Fallback

Priora uses an in-memory execution mutex map (`activeAnalysisMap`) in `AIService` to ensure that duplicate concurrent requests for the same email thread do not trigger multiple redundant LLM calls.

```mermaid
sequenceDiagram
    autonumber
    participant Client as Inbox Thread Reader
    participant AI_API as /api/ai/analyze Route
    participant AISvc as AIService Orchestrator (src/lib/ai-service.ts)
    participant Mutex as In-Memory Mutex Map
    participant DB as Neon PostgreSQL (Thread Model)
    participant Groq as Groq LPU API (openai/gpt-oss-20b)
    participant Gemini as Google Gemini 2.0 API (Fallback)

    Client->>AI_API: POST /api/ai/analyze { threadId, forceReanalyze: false }
    AI_API->>AISvc: analyzeThreadWithGemini(threadId)
    
    alt In-Flight Analysis Active
        AISvc->>Mutex: Check activeAnalysisMap.has(threadId)
        Mutex-->>AISvc: Return existing Promise
        AISvc-->>AI_API: Await and return in-flight result
    else No Active Run
        AISvc->>DB: Query Thread & Email records
        
        alt Thread already analyzed & forceReanalyze == false
            DB-->>AISvc: Return cached analysis fields
            AISvc-->>AI_API: Return formatted AISummary (0ms inference latency)
        else Needs Analysis
            AISvc->>Mutex: Register threadId -> Promise in activeAnalysisMap
            AISvc->>AISvc: Preprocess messages (last 3 messages, slice to 500 chars)
            AISvc->>AISvc: Construct structured JSON prompt with executive instructions
            
            critical Try Groq High-Speed Inference
                AISvc->>Groq: POST /v1/chat/completions (model: openai/gpt-oss-20b, temp: 0.1)
                alt Groq Success (200 OK)
                    Groq-->>AISvc: Structured JSON response (~350ms)
                else Groq Rate Limit (429) or Failure
                    AISvc->>Gemini: Failover: Call Gemini 2.0 Flash / Pro API
                    Gemini-->>AISvc: Structured JSON response
                end
            end

            AISvc->>AISvc: Validate schema, normalize scores (0-100), extract commitments
            AISvc->>DB: Update Thread record (aiSummary, urgencyScore, executiveBrief, keyDecisionRequired, recommendedAction)
            AISvc->>Mutex: Remove threadId from activeAnalysisMap
            AISvc-->>AI_API: Return complete AISummary
            AI_API-->>Client: Render Priority Explainability & Decision Agenda
        end
    end
```

---

### 3.4 Scheduled Email State Machine & CAS Concurrency

To ensure that scheduled emails are delivered at the exact desired second without double-sending or worker race conditions in serverless environments, Priora implements a state machine governed by Compare-And-Swap (CAS) database updates.

#### State Machine Progression:
1. `DRAFT`: Email composed and saved locally.
2. `SCHEDULED`: Email queued with target `scheduledAt` UTC timestamp and client `idempotencyKey`.
3. `SENDING`: Leased by a background worker via atomic SQL `UPDATE ... WHERE status='SCHEDULED' AND lockWorkerId IS NULL`.
4. `SENT`: Successfully submitted to Gmail API (`users.messages.send`). Records `sentGmailMessageId` and `sentAt`.
5. `FAILED`: Delivery failed after `maxAttempts` (default: 3) or fatal recipient rejection.
6. `CANCELLED`: User revoked the scheduled dispatch before execution time.

```mermaid
stateDiagram-v2
    [*] --> DRAFT : User initiates draft
    DRAFT --> SCHEDULED : User selects scheduled time & confirms
    SCHEDULED --> CANCELLED : User clicks "Cancel Send" in Outbox
    SCHEDULED --> SENDING : Worker claims lease (CAS Lock:\nstatus='SCHEDULED' AND lockWorkerId IS NULL)
    
    SENDING --> SENT : Gmail API 200 OK\n(Records sentGmailMessageId)
    SENDING --> SCHEDULED : Transient Error & attempts < maxAttempts\n(Backoff & release lock)
    SENDING --> FAILED : Fatal Error or attempts >= maxAttempts
    
    SENT --> [*]
    CANCELLED --> [*]
    FAILED --> [*]
```

---

### 3.5 Automation Rules Engine & Safety Guardrails

The automation engine (`src/lib/automation-service.ts`) executes declarative rules during ingestion or upon demand. To prevent unintended executive email actions, it enforces a strict 4-stage safety evaluation:

```mermaid
flowchart TD
    Start["New Synchronized Message Ingested"] --> R1{"Is Emergency Kill Switch Active?"}
    R1 -- "YES" --> AbortKill["ABORT: All automations halted globally"]
    R1 -- "NO" --> R2{"Rate Limiter Check\n(<= 5 auto-sends/hour for user?)"}
    
    R2 -- "Exceeded" --> AbortRate["ABORT: Rate limit exceeded\nLog BLOCKED_GUARDRAIL in AutomationLog"]
    R2 -- "Passed" --> R3{"Loop Prevention Filter\n(Is sender 'no-reply' or mailer-daemon?)"}
    
    R3 -- "Loop Detected" --> AbortLoop["ABORT: Automated loop detected\nPrevent endless reply loops"]
    R3 -- "Safe Sender" --> R4{"Sentiment Analysis Guardrail\n(Is email hostile, angry, or escalated?)"}
    
    R4 -- "Negative / Escalated" --> BailoutSentiment["BAILOUT: Do not auto-reply.\nFlag for Manual Executive Review"]
    R4 -- "Neutral / Professional" --> MatchRules{"Evaluate User Rule Conditions\n(Sender, Keywords, Urgency)"}
    
    MatchRules -- "Match Found" --> ExecAction["Execute Specified Action:\n1. Generate AI Draft\n2. Apply Label\n3. Queue Auto-Send"]
    ExecAction --> WriteAudit["Record Immutable Audit Record in AutomationLog"]
    MatchRules -- "No Match" --> End["Complete: No automated action taken"]
```

---

## 4. Frontend Component Hierarchy & Three-Pane Architecture

Priora’s primary user interface is organized into a responsive, high-density **Three-Pane Inbox Workspace** (`src/components/inbox/three-pane-workspace.tsx`):

```mermaid
graph TD
    Root["Dashboard Layout (/(dashboard))"]
    Root --> Shell["DashboardShell (src/components/dashboard/dashboard-shell.tsx)"]
    Shell --> Nav["Sidebar Navigation Hub (Inbox, Dashboard, Briefing, Insights, Automation, Settings)"]
    Shell --> MainContent["Page Main View"]

    MainContent --> Workspace["ThreePaneWorkspace (src/components/inbox/three-pane-workspace.tsx)"]

    subgraph Pane1 ["Pane 1: Navigation & Filter Feed (Left)"]
        FeedNav["Filter Categories:\n- All Messages\n- Urgent Priority (Score >= 75)\n- Action Required\n- Waiting On Radar\n- Scheduled Outbox"]
        FeedList["ThreadFeedList (src/components/inbox/thread-feed-list.tsx)\n- Real-time thread cards\n- Priority badges\n- Unread indicators"]
    end

    subgraph Pane2 ["Pane 2: Conversation Reader (Center)"]
        Reader["ThreadReader (src/components/inbox/thread-reader.tsx)\n- Sanitized conversation history\n- Message expansion & headers\n- Fast action toolbar (Archive, Star, Label, Delete)"]
        DraftComposer["AIDraftComposer (src/components/inbox/ai-draft-composer.tsx)\n- Context-aware reply generator\n- Tone selector (Concise, Formal, Friendly, Direct Refusal)\n- Scheduled Send integration"]
    end

    subgraph Pane3 ["Pane 3: AI Intelligence & Decision Radar (Right)"]
        AIBanner["AISummaryBanner (src/components/inbox/ai-summary-banner.tsx)\n- 2-Sentence Executive Brief\n- Key Decision Required"]
        ExplainPopover["PriorityExplainabilityPopover (src/components/inbox/priority-explainability-popover.tsx)\n- Quantitative Urgency (0-100)\n- Importance rating & reasoning factors"]
        RelCard["RelationshipContextCard (src/components/inbox/relationship-context-card.tsx)\n- Historical interaction frequency\n- Response lag & open commitments"]
        EventBanner["EventSuggestionBanner (src/components/inbox/event-suggestion-banner.tsx)\n- Detected meeting intents\n- One-click Google Calendar insertion"]
    end

    Workspace --> Pane1
    Workspace --> Pane2
    Workspace --> Pane3
```

---

## 5. Architectural Trade-Offs & Design Rationale

| Architectural Decision | Chosen Strategy | Alternative Evaluated | Engineering Rationale |
| :--- | :--- | :--- | :--- |
| **Email Storage Scope** | 15-day rolling plain-text working dataset | Full mailbox replication (all historical emails & HTML) | Prevents gigabytes of database bloat; guarantees executive privacy; respects Gmail as ultimate source of truth. |
| **Email Body Format** | Sanitized `text/plain` only | Raw HTML + embedded styles and images | Eliminates tracking pixels, malicious scripts, and rendering layout breakage across client devices. |
| **AI Inference Provider** | Groq LPU primary (`openai/gpt-oss-20b`) with Gemini fallback | Direct Gemini or OpenAI API only | Sub-400ms inference latency makes real-time email analysis feel instantaneous to executive users. |
| **Concurrency Control** | Database Compare-And-Swap (CAS) row locks | External Redis / BullMQ worker queue | Neon PostgreSQL is already present; eliminates unnecessary Redis infrastructure dependencies and extra billing overhead. |
| **State Caching** | Serverless DB cache with in-memory mutex | Ephemeral in-memory cache only | Persists expensive LLM extractions across user reloads, browser restarts, and serverless cold starts. |
