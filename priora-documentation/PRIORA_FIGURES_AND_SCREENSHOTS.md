# Priora Visual Documentation Package & Academic Figures

## 1. Overview of Academic Figures

This document provides complete, publication-ready **Mermaid diagram source code**, detailed explanatory text, and formal academic figure captions for all primary architectural, data flow, and state machine diagrams in the Priora system.

A report author can directly embed these Mermaid diagrams into their LaTeX, Markdown, or PDF document rendering pipeline to generate high-resolution vector figures.

---

## 2. Diagram Inventory & Source Code

### Figure 1: High-Level System Architecture
- **Description:** Illustrates the four-tier architectural separation of Priora: the Client Presentation Layer (React 19), the Next.js 16 Application Server (Route Handlers & Core Services), the Data Persistence Layer (Neon Serverless PostgreSQL via Prisma ORM v7), and External Enterprise Cloud APIs (Google Identity, Gmail REST API v1, Google Calendar v3, Groq LPU, and Google Gemini).
- **Academic Caption:** *Figure 1: High-level architectural topology of the Priora executive email platform, illustrating separation of concerns between client components, Next.js serverless services, relational persistence cache, and external AI/cloud providers.*

```mermaid
graph TB
    subgraph Client ["Client Presentation Tier (React 19 / Browser)"]
        UI_Nav["Navigation Sidebar"]
        UI_Inbox["Three-Pane Inbox Workspace"]
        UI_Dash["Executive Dashboard & Briefing"]
        UI_Auto["Automation Center & Logs"]
    end

    subgraph AppServer ["Application & API Tier (Next.js 16 Node.js Runtime)"]
        API_Auth["/api/auth (Better Auth)"]
        API_Sync["/api/gmail/sync & threads"]
        API_AI["/api/ai (analyze, briefing, draft)"]
        API_Outbox["/api/gmail/schedule (CAS Outbox)"]
        API_Cal["/api/calendar (free/busy)"]
        API_Rules["/api/automation (rules & logs)"]
    end

    subgraph Persistence ["Data Persistence Tier (Neon Serverless PostgreSQL)"]
        PrismaORM["Prisma ORM v7 Client (@prisma/adapter-pg)"]
        PostgresDB[("PostgreSQL Database\n- Better Auth Sessions & Tokens\n- 15-Day Plain Text Email Cache\n- AI Synthesis & Urgency Scores\n- Atomic Outbox Queue & Audit Logs")]
        PrismaORM --> PostgresDB
    end

    subgraph CloudAPIs ["External Enterprise Cloud Services"]
        Google_OAuth["Google Identity (OAuth 2.0)"]
        Google_Gmail["Gmail REST API v1"]
        Google_Cal["Google Calendar API v3"]
        Groq_LPU["Groq Cloud LPU Inference\n(openai/gpt-oss-20b)"]
        Gemini_AI["Google Gemini 2.0 API (Fallback)"]
    end

    Client --> AppServer
    AppServer --> Persistence
    AppServer --> CloudAPIs
```

---

### Figure 2: End-to-End Email Processing & Attention Triage Pipeline
- **Description:** Traces the entire lifecycle of an incoming communication from remote Gmail arrival through incremental synchronization, privacy-preserving plain-text extraction, in-memory mutex protection, high-speed Groq LPU analysis, database caching, and presentation within the Three-Pane Workspace.
- **Academic Caption:** *Figure 2: End-to-end data processing pipeline representing ingestion, sanitization, AI synthesis, persistence, and triage presentation within Priora.*

```mermaid
flowchart TD
    G1["New Email Arrives on Gmail Server"] --> G2["Sync Triggered (Manual or Cursor-Based Polling)"]
    G2 --> G3["GmailSync Engine queries users.history.list using lastHistoryId"]
    G3 --> G4["Retrieve Thread Messages via Gmail REST API v1"]
    
    subgraph Sanitization ["Privacy Sanitization Pipeline"]
        G4 --> S1["Isolate text/plain MIME parts"]
        S1 --> S2["Strip HTML tags, styles, and tracking pixels"]
        S2 --> S3["Extract attachment metadata (names, sizes) - discard binaries"]
    end

    Sanitization --> D1["Upsert Thread & Email records in PostgreSQL Cache"]
    D1 --> A1{"Check Thread Analyzed Status in DB"}
    
    A1 -- "Cached & Fresh" --> CacheHit["Return Persisted AISummary (0ms LLM Latency)"]
    A1 -- "Needs Analysis" --> Mutex["Acquire Thread Lock in activeAnalysisMap Mutex"]
    
    Mutex --> GroqInference["Invoke Groq LPU API (openai/gpt-oss-20b)\n- Urgency Score (0-100)\n- Executive Briefing\n- Action Items & Commitments\n- Suggested Reply"]
    
    GroqInference --> Persist["Transactional Update to Thread Model in PostgreSQL"]
    Persist --> ReleaseMutex["Release Mutex Lock"]
    ReleaseMutex --> UI["Render Priority Badge, Decision Agenda & Reply Draft in Workspace"]
    CacheHit --> UI
```

---

### Figure 3: Google OAuth 2.0 & Session Authorization Sequence
- **Description:** Documents the secure OAuth 2.0 handshake using Better Auth with Google's Identity Platform, requesting offline access and granular Gmail/Calendar scopes, followed by encrypted token storage in PostgreSQL and session cookie issuance.
- **Academic Caption:** *Figure 3: Sequence diagram of the Better Auth Google OAuth 2.0 authorization handshake and session lifecycle.*

```mermaid
sequenceDiagram
    autonumber
    actor Executive as Executive User
    participant Browser as Client Browser
    participant API as /api/auth (Better Auth)
    participant Google as Google OAuth 2.0 Server
    participant DB as Neon PostgreSQL (Prisma)

    Executive->>Browser: Access /login & click "Sign in with Google"
    Browser->>API: Initiate sign-in (/api/auth/sign-in/social?provider=google)
    API->>Google: Redirect to consent portal (scopes: gmail.readonly, gmail.send, gmail.modify, calendar.freebusy)
    Google->>Executive: Display consent screen requesting mailbox permissions
    Executive->>Google: Grant permissions
    Google->>API: Callback with authorization code
    API->>Google: Exchange authorization code for Access & Refresh Tokens
    Google-->>API: Return OAuth 2.0 tokens & expiry limits
    API->>DB: Upsert User profile record
    API->>DB: Persist tokens into Account model (encrypted accessToken, refreshToken)
    API->>DB: Create Session record (token, expiresAt)
    API-->>Browser: Set HTTP-only Secure Session Cookie
    Browser->>Browser: Navigate to /inbox
```

---

### Figure 4: Gmail Ingestion & Incremental Synchronization Flow
- **Description:** Details the cursor-based synchronization engine that evaluates `lastHistoryId` to fetch incremental mailbox deltas or falls back to recent 15-day thread queries if the cursor has expired.
- **Academic Caption:** *Figure 4: Ingestion logic flow distinguishing initial mailbox synchronization from incremental cursor-based synchronization.*

```mermaid
flowchart TD
    Start["Trigger Sync (/api/gmail/sync)"] --> CheckAccount["Query GmailAccount & SyncState from Database"]
    CheckAccount --> HasHistory{"Does lastHistoryId exist in SyncState?"}

    HasHistory -- "YES" --> QueryHistory["Call Gmail API: users.history.list?startHistoryId=lastHistoryId"]
    QueryHistory --> HistoryValid{"Is History valid & available?"}
    
    HistoryValid -- "YES" --> ProcessDelta["Extract modified Thread IDs from history delta"]
    HistoryValid -- "NO (Expired/404)" --> FallbackRecent["Fallback: Call users.threads.list?maxResults=50"]
    
    HasHistory -- "NO" --> FallbackRecent
    
    FallbackRecent --> ProcessThreads["Fetch full threads via users.threads.get"]
    ProcessDelta --> ProcessThreads

    ProcessThreads --> Sanitize["Sanitize plain text body & extract attachment metadata"]
    Sanitize --> BatchUpsert["Batch Upsert Thread & Email records in PostgreSQL"]
    BatchUpsert --> UpdateSyncState["Update SyncState: lastHistoryId=newHistoryId, status='idle'"]
    UpdateSyncState --> Finish["Return 200 OK with sync metrics"]
```

---

### Figure 5: Relational Database Entity Relationship Diagram (ERD)
- **Description:** Comprehensive relational diagram documenting all 10 verified models in `prisma/schema.prisma` with primary keys, foreign keys, and cardinalities.
- **Academic Caption:** *Figure 5: Entity-Relationship Diagram of the Priora database schema implemented in Neon PostgreSQL via Prisma ORM v7.*

```mermaid
erDiagram
    User ||--o{ Session : "has"
    User ||--o{ Account : "owns"
    User ||--o{ GmailAccount : "connects"
    User ||--o{ SyncState : "tracks"
    User ||--o{ ScheduledEmail : "schedules"
    User ||--o{ AutomationRule : "configures"
    User ||--o{ AutomationLog : "audits"

    GmailAccount ||--o| SyncState : "maintains"
    GmailAccount ||--o{ Thread : "aggregates"
    GmailAccount ||--o{ Email : "contains"
    GmailAccount ||--o{ Label : "classifies"
    GmailAccount ||--o{ ScheduledEmail : "dispatches"

    Thread ||--o{ Email : "stores"
    Thread ||--o{ LabelOnThread : "tagged"
    Label ||--o{ LabelOnThread : "assigned"

    AutomationRule ||--o{ AutomationLog : "generates"

    User {
        string id PK
        string email UK
        string name
        boolean emailVerified
        datetime createdAt
    }

    Thread {
        string id PK
        string gmailThreadId
        string accountId FK
        string subject
        string priority
        string category
        int urgencyScore
        int importanceScore
        string executiveBrief
        string keyDecisionRequired
        json keyInformation
        datetime analyzedAt
    }

    Email {
        string id PK
        string gmailId
        string threadId FK
        string accountId FK
        string fromEmail
        string toEmail
        string bodyText
        datetime internalDate
    }

    ScheduledEmail {
        string id PK
        string userId FK
        string accountId FK
        string subject
        datetime scheduledAt
        string status
        string idempotencyKey
        string lockWorkerId
        datetime lockAcquiredAt
        int attempts
    }

    AutomationRule {
        string id PK
        string userId FK
        string name
        boolean isActive
        int priorityOrder
        json conditions
        json actions
    }

    AutomationLog {
        string id PK
        string userId FK
        string ruleId FK
        string actionExecuted
        string status
        json diagnostics
        datetime createdAt
    }
```

---

### Figure 6: AI Inference Pipeline with Dual-Engine Fallback
- **Description:** Visualizes the inference failover mechanism: queries Groq LPU (`openai/gpt-oss-20b`) first for low latency, cycles candidate models upon rate limiting (429), and automatically falls back to Google Gemini 2.0 API.
- **Academic Caption:** *Figure 6: Multi-model AI inference pipeline with sub-second Groq execution and automated Gemini failover.*

```mermaid
flowchart TD
    Req["Incoming Thread Analysis Request"] --> CheckCache{"Analysis cached in PostgreSQL?"}
    CheckCache -- "YES" --> ReturnCache["Return Cached Analysis (0ms Latency)"]
    
    CheckCache -- "NO" --> PreparePrompt["Preprocess Messages (Last 3 msgs, <= 500 chars)\nInject Structured JSON Schema"]
    PreparePrompt --> CallGroq["Call Groq LPU API (model: openai/gpt-oss-20b)"]
    
    CallGroq --> GroqStatus{"Response Status"}
    GroqStatus -- "200 OK" --> ParseJSON["Parse & Validate JSON Schema"]
    
    GroqStatus -- "429 / Rate Limit" --> CandidateLoop{"Try Candidate Groq Models\n(compound-mini, qwen3.6-27b)"}
    CandidateLoop -- "Candidate 200 OK" --> ParseJSON
    CandidateLoop -- "All Groq Models Busy" --> FailoverGemini["Failover: Call Google Gemini 2.0 API"]
    
    FailoverGemini --> GeminiStatus{"Gemini Response"}
    GeminiStatus -- "200 OK" --> ParseJSON
    GeminiStatus -- "Error" --> HardError["Return Graceful Error & Fallback Summary"]
    
    ParseJSON --> PersistDB["Persist Results in Thread Table\n(urgencyScore, executiveBrief, keyDecision)"]
    PersistDB --> Done["Return Structured AISummary to Client"]
```

---

### Figure 7: Priority Scoring & Urgency Evaluation Workflow
- **Description:** Illustrates the evaluation criteria used by the AI engine to classify emails into Urgency/Importance quadrants and assign actionable priority ratings.
- **Academic Caption:** *Figure 7: Priority evaluation workflow mapping thread context into quantitative urgency and importance ratings.*

```mermaid
flowchart TD
    Input["Email Thread Content & Metadata"] --> E1["Analyze Sender Relationship & Authority"]
    Input --> E2["Detect Explicit Time Deadlines ('Today', 'By 5pm', 'Urgent')"]
    Input --> E3["Identify Pending Decision Requirements"]
    Input --> E4["Evaluate Sentiment (Frustrated, Escalated, Professional)"]
    
    E1 & E2 & E3 & E4 --> ModelScore["AI Synthesis & Scoring Engine"]
    
    ModelScore --> Calc["Calculate Quantitative Metrics:\n- Urgency Score (0-100)\n- Importance Score (0-100)"]
    
    Calc --> Quadrant{"Score Threshold Evaluation"}
    Quadrant -- "Urgency >= 75" --> Urgent["Urgent Priority (Red Badge)\nImmediate Action Required"]
    Quadrant -- "Urgency 50-74" --> High["High Priority (Amber Badge)\nAttention Today"]
    Quadrant -- "Urgency 25-49" --> Normal["Normal Priority (Blue Badge)\nStandard Triage"]
    Quadrant -- "Urgency < 25" --> Low["Low Priority (Gray Badge)\nFYI / Newsletter"]

    Urgent & High & Normal & Low --> PersistScore["Persist Priority & Insights in Thread Model"]
```

---

### Figure 8: Daily Executive Briefing & Decision Agenda Generation
- **Description:** Details how the system aggregates all active inbox threads to generate the morning executive digest and highlight critical blockers.
- **Academic Caption:** *Figure 8: Generation pipeline for the Daily Executive Briefing and Decision Agenda.*

```mermaid
flowchart TD
    Trigger["Executive Navigates to /briefing or Dashboard Loads"] --> Query["Query All Unarchived Threads from PostgreSQL"]
    Query --> FilterUrgent["Filter Threads: priority = 'urgent' OR urgencyScore >= 75 OR actionRequired = true"]
    Query --> FilterWaiting["Filter Threads: Awaiting counterparty response"]
    
    FilterUrgent --> ExtractAgenda["Extract Top 5 Action Items:\n- Action Title\n- Extracted Deadlines\n- Counterparty / Assignee Name"]
    
    FilterWaiting --> CountStats["Calculate Triage Metrics:\n- Urgent Item Count\n- Waiting-On Count\n- Total Active Conversations"]
    
    ExtractAgenda & CountStats --> FormulateDigest["Synthesize Natural Language Executive Digest Summary"]
    FormulateDigest --> RenderUI["Render Interactive Executive Briefing Card & Decision Agenda"]
```

---

### Figure 9: Scheduled Email Outbox State Machine & CAS Concurrency
- **Description:** Illustrates the finite state machine and Compare-And-Swap (CAS) locking mechanism that guarantees reliable scheduled delivery without worker race conditions.
- **Academic Caption:** *Figure 9: State transition diagram for scheduled email delivery with Compare-And-Swap (CAS) row locking.*

```mermaid
stateDiagram-v2
    [*] --> DRAFT : User composes email
    DRAFT --> SCHEDULED : Schedule date/time confirmed (UTC timestamp & idempotencyKey saved)
    SCHEDULED --> CANCELLED : User revokes send via Outbox UI
    
    SCHEDULED --> SENDING : Worker claims row lock via atomic SQL update:\nUPDATE ... WHERE status='SCHEDULED' AND lockWorkerId IS NULL
    
    SENDING --> SENT : Gmail API confirms delivery (sentGmailMessageId recorded)
    
    SENDING --> SCHEDULED : Transient error & attempts < maxAttempts (release lock with backoff)
    SENDING --> FAILED : Fatal error or attempts >= maxAttempts
    
    SENT --> [*]
    CANCELLED --> [*]
    FAILED --> [*]
```

---

### Figure 10: Multi-Tiered Email Automation Rules Engine & Safety Guardrails
- **Description:** Shows the 4-layer safety filtering architecture applied before any automated email action is dispatched.
- **Academic Caption:** *Figure 10: Multi-layer safety architecture and guardrail evaluation workflow for automated email execution.*

```mermaid
flowchart TD
    NewMsg["Synchronized Inbound Message"] --> G1{"Guardrail 1: Emergency Kill Switch"}
    G1 -- "Active" --> AbortAll["ABORT ALL: System halted globally"]
    
    G1 -- "Disabled" --> G2{"Guardrail 2: Hourly Rate Limiter\n(<= 5 auto-sends/hr?)"}
    G2 -- "Exceeded" --> LogLimit["ABORT: Rate limit exceeded\nLog BLOCKED_GUARDRAIL"]
    
    G2 -- "Passed" --> G3{"Guardrail 3: Loop Prevention Filter\n(Is sender no-reply or daemon?)"}
    G3 -- "Loop Risk" --> LogLoop["ABORT: Automated loop detected\nSuppress auto-reply"]
    
    G3 -- "Safe Sender" --> G4{"Guardrail 4: Sentiment Bailout\n(Is sentiment hostile or escalated?)"}
    G4 -- "Hostile/Angry" --> LogBailout["BAILOUT: Suppress auto-reply\nRoute for manual executive review"]
    
    G4 -- "Professional/Neutral" --> Match["Evaluate User Rules (Conditions: Sender, Keywords, Priority)"]
    Match -- "Rule Matched" --> Action["Execute Action: Generate Draft or Auto-Send"]
    Action --> Audit["Write Audit Record to AutomationLog"]
    Match -- "No Match" --> Exit["No Action Required"]
```

---

### Figure 11: Three-Pane Executive Workspace Component Layout
- **Description:** Structural layout of the primary Three-Pane Workspace illustrating the information hierarchy from triage feeds to message details and AI decision intelligence.
- **Academic Caption:** *Figure 11: Information architecture and component layout of Priora's Three-Pane Inbox Workspace.*

```mermaid
graph TD
    subgraph ThreePaneWorkspace ["ThreePaneWorkspace (src/components/inbox/three-pane-workspace.tsx)"]
        subgraph Pane1 ["Left Pane: Triage Feed List"]
            FeedFilters["Feed Selector:\n- All Inboxes\n- Urgent Priority (Urgency >= 75)\n- Action Required\n- Waiting On Radar\n- Scheduled Outbox"]
            FeedItems["Thread Cards:\n- Sender & Timestamp\n- Priority Badge\n- Subject & Snippet\n- Unread Indicator"]
        end

        subgraph Pane2 ["Center Pane: Conversation Reader"]
            ReaderHeader["Thread Subject & Quick Actions (Archive, Star, Label, Delete)"]
            MessageStack["Chronological Message Cards (Sanitized Plain Text Bodies)"]
            DraftBox["AI Draft Composer:\n- Context-Grounded Reply Editor\n- Tone Selector\n- Scheduled Send Picker"]
        end

        subgraph Pane3 ["Right Pane: AI Decision Radar"]
            BriefCard["2-Sentence Executive Brief"]
            DecisionCard["Key Decision Required"]
            ExplainCard["Priority Explainability (Urgency & Importance Scores)"]
            CommitCard["Extracted Commitments & Deadlines"]
            CalCard["Event Suggestion & Free/Busy Intelligence"]
        end
    end
```

---

## 3. UI Screenshot Capture & Verification Checklist

To visually substantiate the academic report, the author should capture high-resolution screenshots of the active running application (`npm run dev` at `http://localhost:3000`).

| Figure # | Target Application Screen | UI Route | Key Visual Elements to Highlight | Status / Artifact |
| :--- | :--- | :--- | :--- | :--- |
| **UI-01** | **Authentication Portal** | `/login` | Google OAuth button, executive branding, clean minimal login card. | Capture from browser |
| **UI-02** | **Three-Pane Inbox Workspace** | `/inbox` | Full three-pane layout: feed on left, reader in center, AI radar on right. | Capture from browser |
| **UI-03** | **Priority Explainability Popover** | `/inbox` (Click priority badge) | Popover displaying quantitative urgency score (0–100), importance score, and reasoning breakdown. | Capture from browser |
| **UI-04** | **AI Reply Draft Composer** | `/inbox` (Click Draft with AI) | Tone selector buttons (`Concise`, `Formal`, `Friendly`), generated draft text, and intent strategy card. | Capture from browser |
| **UI-05** | **Scheduled Send Popover** | `/inbox` (Click schedule dropdown) | Timezone selector, preset buttons ("Tomorrow 8:00 AM"), and custom date/time picker. | Capture from browser |
| **UI-06** | **Scheduled Outbox Management** | `/inbox` (Select Scheduled Feed) | List of queued dispatches with UTC timestamps, recipient chips, and "Cancel Send" action buttons. | Capture from browser |
| **UI-07** | **Daily Executive Briefing** | `/briefing` | Executive digest summary banner, urgent items count badge, and top prioritized action items list. | Capture from browser |
| **UI-08** | **Event Suggestion Banner** | `/inbox` (Open meeting thread) | Calendar proposal detection, busy slot conflict indicator, and "Create Google Calendar Event" action. | Capture from browser |
| **UI-09** | **Waiting-On Radar** | `/dashboard` or `/inbox` | Dependency cards showing counterparty name, days pending, and original request snippet. | Capture from browser |
| **UI-10** | **Productivity & Focus Insights** | `/insights` | Response time distribution charts, communication breakdown by priority, and time-saved metrics. | Capture from browser |
| **UI-11** | **Automation Rules & Audit Center** | `/automation` | Rule creation modal, safety guardrail toggles, emergency kill switch banner, and immutable audit log table. | Capture from browser |
