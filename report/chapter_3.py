"""
Chapter 3: Methodology and System Design for Priora Academic Report.
Exhaustively detailed technical chapter grounded in repository implementation.
"""

from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from generate_full_report import (
    add_heading_1, add_heading_2, add_heading_3, add_body_p,
    add_figure_image, add_code_block, set_cell_background, set_cell_padding, set_table_styling,
    format_paragraph, format_cell_p
)

COLOR_PRIMARY = RGBColor(15, 23, 42)
COLOR_HEADING = RGBColor(0, 0, 0)
COLOR_TEXT = RGBColor(15, 23, 42)

def build_chapter_3(doc):
    add_heading_1(doc, "CHAPTER 3: METHODOLOGY AND SYSTEM DESIGN")

    # 3.1 System Overview
    add_heading_2(doc, "3.1 System Overview and End-to-End Workflow")
    add_body_p(
        doc,
        "Priora is architectured as an intelligent attention-management system that sits between the executive user and "
        "their underlying Google Gmail communications repository. The system does not replace Gmail as the ultimate source "
        "of truth; rather, it establishes an autonomous intelligence layer that synchronizes raw correspondence, computes "
        "structured semantic abstractions, evaluates operational urgency, and surfaces high-stakes decision agendas in real time. "
        "The end-to-end operational lifecycle progresses through six sequential phases:\n"
        "1. Identity & Scoped Authorization: Executive initiates Google OAuth 2.0 authentication via Better Auth, granting multi-scope delegated access.\n"
        "2. Incremental Mailbox Ingestion: The synchronization engine fetches message histories within a rolling 15-day window using Gmail History IDs.\n"
        "3. Plain-Text Normalization & Caching: Raw RFC-2822 MIME payloads are decoded, stripped of tracking pixels and binary attachments, and cached in PostgreSQL via Prisma.\n"
        "4. Low-Latency AI Analysis: Unanalyzed threads are dispatched to Groq LPU hardware (openai/gpt-oss-20b), which returns strictly validated JSON schemas in sub-400ms.\n"
        "5. Explainable Priority Scoring: The scoring engine evaluates time proximity, stakeholder hierarchy, and action requirements to assign Urgency (0–100) and Importance (0–100) scores.\n"
        "6. High-Density Workspace Presentation: The triaged threads are hydrated into an interactive 3-pane workstation, morning executive briefing, and context-aware AI draft composer."
    )

    # 3.2 Three-Tier Architecture
    add_heading_2(doc, "3.2 Three-Tier Component Architecture")
    add_body_p(
        doc,
        "To achieve enterprise-grade scalability, modularity, and responsiveness, Priora implements a rigorous three-tier architecture:\n"
        "• Tier 1: Client Workspace Tier (Edge/Browser): Built using React 19, Next.js 16 App Router, and Tailwind CSS v4. Incorporates an edge client cache (`localStorage`) storing rolling working sets for sub-10ms instantaneous thread reader hydration. Manages Server-Sent Events (SSE) connections for live push reactivity.\n"
        "• Tier 2: Core Application & API Service Tier (Next.js Serverless Route Handlers): Co-located serverless endpoints executing in Node.js runtime. Encapsulates business logic across distinct modular services: `GmailSync`, `GmailService`, `AIService`, `ScheduledEmailService`, `AutomationService`, `CalendarService`, and `InsightsService`.\n"
        "• Tier 3: Persistence & External Integration Layer: Comprises Neon Serverless PostgreSQL (managed via Prisma ORM v7 with `@prisma/adapter-pg` and persistent connection pooling), Groq LPU / Google Gemini inference APIs, Google Calendar API v3, and Google Cloud Pub/Sub push notification webhooks."
    )

    # 3.3 Auth & Authorization
    add_heading_2(doc, "3.3 Authentication and Authorization Infrastructure")
    add_body_p(
        doc,
        "User authentication is governed by Better Auth v1.6.25 (`src/lib/auth.ts`) utilizing the Prisma PostgreSQL adapter. "
        "Social login is established exclusively through Google OAuth 2.0 with offline access (`accessType: 'offline'`) and forced consent "
        "prompting (`prompt: 'consent'`) to guarantee acquisition of long-lived refresh tokens. The application requests a calibrated "
        "multi-scope permission bundle:\n"
        "• `openid`, `userinfo.email`, `userinfo.profile`: User identity verification and executive profile hydration.\n"
        "• `https://www.googleapis.com/auth/gmail.readonly`: Unrestricted thread and message metadata reading.\n"
        "• `https://www.googleapis.com/auth/gmail.modify`: Modifying message labels (archive, mark read, snooze) in live Gmail.\n"
        "• `https://www.googleapis.com/auth/gmail.send`: Dispatching approved user replies and scheduled communications.\n"
        "• `https://www.googleapis.com/auth/gmail.compose`: Generating draft messages directly inside the user's Gmail mailbox."
    )
    add_body_p(
        doc,
        "Token freshness is maintained by the automated `getValidAccessToken(userId)` protocol (`src/lib/gmail-service.ts`). "
        "Before any upstream Google API request is dispatched, the service checks whether `accessTokenExpiresAt < Date.now() + 60,000ms`. "
        "If expired, an asynchronous POST request is transmitted to `https://oauth2.googleapis.com/token` utilizing the stored "
        "`refreshToken`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET`. The newly issued access token is atomically persisted to "
        "the PostgreSQL `Account` table, ensuring active user sessions remain 100% uninterrupted."
    )

    add_figure_image(
        doc,
        "fig_3_1_auth_flow.png",
        "Figure 3.1: Google OAuth 2.0 Multi-Scope Authentication and Proactive Token Refresh Lifecycle",
        width_in=4.5
    )

    # 3.4 Gmail Sync & Ingestion
    add_heading_2(doc, "3.4 Gmail Synchronization, Parsing, and Ingestion Engine")
    add_body_p(
        doc,
        "Email ingestion (`src/lib/gmail-sync.ts`) is designed for maximum throughput, quota efficiency, and data cleanliness. "
        "Full mailbox synchronizations employ a rolling 15-day temporal filter (`after:timestamp`), bounding query volume while capturing "
        "all active business threads. The engine discovers up to 500 candidate threads across paginated API calls, extracts history IDs, "
        "and compares inbound thread IDs and snippets against locally persisted PostgreSQL records."
    )
    add_body_p(
        doc,
        "Threads identified as new or modified are fetched concurrently in worker batches of 8. Raw MIME payloads are decoded using "
        "RFC-4648 URL-safe Base64 decoding (`decodeBase64Url()`). A recursive payload parser (`extractPlainTextBody()`) traverses "
        "nested `multipart/alternative` and `multipart/mixed` MIME structures, extracting strictly `text/plain` body content while "
        "discarding tracking pixels, inline CSS, and executable attachments. Inbound sender strings ('John Doe <john@corp.com>') are "
        "parsed via regular expression matching to separate human-readable names from verified RFC-822 email addresses. Synchronized "
        "records are atomically upserted into PostgreSQL using Prisma transactions, and a Server-Sent Event (`new-email`) is broadcasted."
    )
    add_body_p(
        doc,
        "For real-time push ingestion, Priora registers a Google Cloud Pub/Sub watch subscription (`src/lib/gmail-watch.ts`) targeting "
        "the `INBOX` label. When new messages arrive, Google Pub/Sub transmits an encrypted webhook POST to `/api/webhooks/gmail`. "
        "The endpoint decodes the payload, extracts the updated `historyId`, and triggers `syncGmailHistoryDelta()`, executing an "
        "incremental delta sync via `users.history.list()` in 200–500ms."
    )

    add_figure_image(
        doc,
        "fig_3_2_gmail_sync.png",
        "Figure 3.2: Concurrent Gmail Synchronization and History Delta Ingestion Pipeline",
        width_in=4.5
    )

    # 3.5 Database Design & Entity Modeling
    add_heading_2(doc, "3.5 Database Design and Relational Entity Modeling")
    add_body_p(
        doc,
        "The persistence layer is implemented in Neon Serverless PostgreSQL and defined declaratively in `prisma/schema.prisma`. "
        "PostgreSQL functions strictly as an AI synthesis and metadata cache layer, with Gmail serving as the immutable external "
        "source of truth. The schema encapsulates 10 relational entities engineered for high-performance indexing, cascade deletion, "
        "and auditability. Table 3.1 details the complete entity dictionary and relational invariants."
    )

    # Table 3.1
    p_tbl = doc.add_paragraph()
    format_paragraph(p_tbl, space_after=4, space_before=10, align=WD_ALIGN_PARAGRAPH.CENTER)
    p_tbl.paragraph_format.keep_with_next = True
    r_tbl = p_tbl.add_run("Table 3.1: Complete Prisma Entity Dictionary and Relational Invariants")
    r_tbl.font.name = 'Times New Roman'
    r_tbl.font.size = Pt(11)
    r_tbl.font.bold = True

    t3 = doc.add_table(rows=11, cols=3)
    t3.alignment = WD_TABLE_ALIGNMENT.CENTER
    t3.autofit = False
    t3.columns[0].width = Inches(1.8)
    t3.columns[1].width = Inches(2.2)
    t3.columns[2].width = Inches(2.4)

    t3_data = [
        ("Entity Model", "Primary Keys & Invariants", "Core Purpose & Architectural Relationships"),
        ("User", "id (CUID, PK), email (Unique)", "Executive profile record; cascade parent to Sessions, Accounts, Rules."),
        ("Session", "id (CUID, PK), token (Unique)", "Active Better Auth web session; tracks ipAddress, userAgent, expiry."),
        ("Account", "id (CUID, PK), userId (FK)", "OAuth 2.0 provider credentials; holds accessToken, refreshToken, scope."),
        ("GmailAccount", "id (CUID, PK), [userId, email] Unique", "Connected mailbox metadata; stores historyId, lastSyncedAt timestamp."),
        ("SyncState", "id (CUID, PK), accountId (FK, Unique)", "Tracks sync health (idle/syncing/error), totalThreads, lastHistoryId."),
        ("Thread", "id (CUID, PK), [accountId, gmailThreadId] Unique", "AI cache layer; stores aiSummary, executiveBrief, scores, JSON metadata."),
        ("Email", "id (CUID, PK), [accountId, gmailId] Unique", "Sanitized plaintext message; stores bodyText, headers, attachmentMeta JSON."),
        ("Label / LabelOnThread", "id (CUID, PK), [threadId, labelId] PK", "Gmail label tracking (INBOX, UNREAD, STARRED); many-to-many join model."),
        ("ScheduledEmail", "id (CUID, PK), [accountId, idempotencyKey] Unique", "Queue for future dispatch (RFC-001); stores UTC time, CAS lock, status."),
        ("AutomationRule / Log", "id (CUID, PK), userId (FK)", "Declarative rules (RFC-003); stores conditions/actions JSON & forensic audit logs."),
    ]
    for r_idx, (c0, c1, c2) in enumerate(t3_data):
        row = t3.rows[r_idx]
        for c_idx, val in enumerate([c0, c1, c2]):
            cell = row.cells[c_idx]
            set_cell_padding(cell, top=25, bottom=25, left=50, right=50)
            p = cell.paragraphs[0]
            format_cell_p(p, align=WD_ALIGN_PARAGRAPH.CENTER if r_idx==0 else WD_ALIGN_PARAGRAPH.LEFT)
            r = p.add_run(val)
            r.font.name = 'Times New Roman'
            r.font.size = Pt(9.0 if r_idx>0 else 9.5)
            r.font.bold = (r_idx == 0 or c_idx == 0)
            if r_idx == 0:
                set_cell_background(cell, "EBF3FA")
                r.font.color.rgb = COLOR_HEADING
            else:
                r.font.color.rgb = COLOR_TEXT
    set_table_styling(t3)

    add_figure_image(
        doc,
        "fig_3_3_er_diagram.png",
        "Figure 3.3: Relational Entity-Relationship (ER) Architecture (Prisma & Neon PostgreSQL)",
        width_in=4.5
    )

    # 3.6 AI Pipeline & JSON Schema
    add_heading_2(doc, "3.6 AI Email Analysis Pipeline and Structured JSON Schema")
    add_body_p(
        doc,
        "The AI semantic analysis pipeline (`src/lib/ai-service.ts` and `src/lib/groq.ts`) is engineered to extract structured "
        "decision intelligence from conversational threads with sub-400ms latency. To avoid token inflation and respect TPM rate "
        "limits, input threads are compressed to the latest 3 message exchanges, with individual body texts cleaned and truncated "
        "to 500 characters. This guarantees that total inference prompt payloads remain strictly under 300 tokens."
    )
    add_body_p(
        doc,
        "The inference engine communicates with Groq's OpenAI-compatible completions API using `response_format: { type: 'json_object' }` "
        "at temperature 0.1 for maximum determinism. The system prompt instructs the model to act as Priora's Executive Email Decision Engine, "
        "enforcing a strict JSON schema. Table 3.2 details the complete structured extraction schema."
    )

    # Table 3.2
    p_tbl = doc.add_paragraph()
    format_paragraph(p_tbl, space_after=4, space_before=10, align=WD_ALIGN_PARAGRAPH.CENTER)
    p_tbl.paragraph_format.keep_with_next = True
    r_tbl = p_tbl.add_run("Table 3.2: Structured AI Output Schema Definitions and Field Constraints")
    r_tbl.font.name = 'Times New Roman'
    r_tbl.font.size = Pt(11)
    r_tbl.font.bold = True

    t4 = doc.add_table(rows=10, cols=3)
    t4.alignment = WD_TABLE_ALIGNMENT.CENTER
    t4.autofit = False
    t4.columns[0].width = Inches(1.8)
    t4.columns[1].width = Inches(1.8)
    t4.columns[2].width = Inches(2.8)

    t4_data = [
        ("Field Identifier", "Data Type & Constraints", "Semantic Description & UI Surface"),
        ("summary", "String (1–2 sentences)", "High-level overview of message content for email feed cards."),
        ("executiveBrief", "String (2 sentences max)", "Crisp tl;dr focused strictly on what occurred and what action is required."),
        ("priority", "Enum (urgent/high/normal/low)", "Primary priority classification determining inbox badge styling."),
        ("category", "Enum (action_required/deadline_today/vip/fyi/newsletter)", "Categorical folder routing tag."),
        ("urgencyScore", "Integer (0 to 100)", "Temporal proximity score measuring deadline immediacy."),
        ("importanceScore", "Integer (0 to 100)", "Strategic business impact score based on sender role and decisions."),
        ("actionRequired", "Boolean", "Binary flag indicating whether executive input or reply is required."),
        ("commitments", "Array of ExtractedCommitment Objects", "Action items with task, owner (YOU/COUNTERPARTY), deadlineType, confidence."),
        ("suggestedReply", "String (Formatted Prose)", "Pre-composed context-aware response draft ready for 1-click dispatch."),
    ]
    for r_idx, (c0, c1, c2) in enumerate(t4_data):
        row = t4.rows[r_idx]
        for c_idx, val in enumerate([c0, c1, c2]):
            cell = row.cells[c_idx]
            set_cell_padding(cell, top=25, bottom=25, left=50, right=50)
            p = cell.paragraphs[0]
            format_cell_p(p, align=WD_ALIGN_PARAGRAPH.CENTER if r_idx==0 else WD_ALIGN_PARAGRAPH.LEFT)
            r = p.add_run(val)
            r.font.name = 'Times New Roman'
            r.font.size = Pt(9.0 if r_idx>0 else 9.5)
            r.font.bold = (r_idx == 0 or c_idx == 0)
            if r_idx == 0:
                set_cell_background(cell, "EBF3FA")
                r.font.color.rgb = COLOR_HEADING
            else:
                r.font.color.rgb = COLOR_TEXT
    set_table_styling(t4)

    add_figure_image(
        doc,
        "fig_3_4_ai_pipeline.png",
        "Figure 3.4: Multi-Stage AI Email Analysis, Schema Enforcement, and Decision Extraction Pipeline",
        width_in=4.5
    )

    # 3.7 Explainable Priority Scoring
    add_heading_2(doc, "3.7 Explainable Priority Scoring and Urgency Computation")
    add_body_p(
        doc,
        "Rather than computing priority as an opaque single scalar, Priora evaluates correspondence across two independent orthogonal axes: "
        "Urgency ($U \\in [0, 100]$), representing temporal deadline proximity, and Importance ($I \\in [0, 100]$), representing strategic "
        "stakeholder value. Threads are mapped into a 4-quadrant decision matrix (Figure 3.5), directly driving feed routing."
    )
    add_body_p(
        doc,
        "To provide verifiable transparency, the `PriorityExplainabilityPopover` (`src/components/inbox/priority-explainability-popover.tsx`) "
        "deconstructs scores into explicit contributing signals (Table 3.3). When an executive views a thread, clicking the score badge "
        "reveals the exact additive factor breakdown. Furthermore, the component includes executive tuning controls (`Set Urgent`, `Mark VIP`, `Lower`), "
        "enabling direct manual overrides that dynamically update local weighting heuristics."
    )

    # Table 3.3
    p_tbl = doc.add_paragraph()
    format_paragraph(p_tbl, space_after=4, space_before=10, align=WD_ALIGN_PARAGRAPH.CENTER)
    p_tbl.paragraph_format.keep_with_next = True
    r_tbl = p_tbl.add_run("Table 3.3: Contributing Signal Weights for Explainable AI Priority Scoring")
    r_tbl.font.name = 'Times New Roman'
    r_tbl.font.size = Pt(11)
    r_tbl.font.bold = True

    t5 = doc.add_table(rows=5, cols=3)
    t5.alignment = WD_TABLE_ALIGNMENT.CENTER
    t5.autofit = False
    t5.columns[0].width = Inches(2.0)
    t5.columns[1].width = Inches(1.4)
    t5.columns[2].width = Inches(3.0)

    t5_data = [
        ("Heuristic Factor Label", "Score Impact", "Evaluation Criteria & Detection Logic"),
        ("Key Stakeholder (VIP)", "+35 points", "Sender matches known investor, board member, or executive domain tag."),
        ("Time Sensitivity", "+30 points", "Natural language processing detects explicit deadline within 24–48 hours."),
        ("Decision Requirement", "+25 points", "Thread contains blocking approval, contract sign-off, or unconfirmed proposal."),
        ("Internal Team Synchronization", "+20 points", "Inbound sender matches corporate domain requiring internal alignment."),
    ]
    for r_idx, (c0, c1, c2) in enumerate(t5_data):
        row = t5.rows[r_idx]
        for c_idx, val in enumerate([c0, c1, c2]):
            cell = row.cells[c_idx]
            set_cell_padding(cell, top=25, bottom=25, left=50, right=50)
            p = cell.paragraphs[0]
            format_cell_p(p, align=WD_ALIGN_PARAGRAPH.CENTER if r_idx==0 else WD_ALIGN_PARAGRAPH.LEFT)
            r = p.add_run(val)
            r.font.name = 'Times New Roman'
            r.font.size = Pt(9.0 if r_idx>0 else 9.5)
            r.font.bold = (r_idx == 0 or c_idx == 0)
            if r_idx == 0:
                set_cell_background(cell, "EBF3FA")
                r.font.color.rgb = COLOR_HEADING
            else:
                r.font.color.rgb = COLOR_TEXT
    set_table_styling(t5)

    add_figure_image(
        doc,
        "fig_3_5_scoring_matrix.png",
        "Figure 3.5: Dual-Axis Urgency vs. Importance Priority Scoring Matrix and Attention Surfacing",
        width_in=4.5
    )

    # 3.8 AI Lifecycle & Cache Freshness (RFC-004)
    add_heading_2(doc, "3.8 AI Analysis Lifecycle, Cache Freshness, and Delta Re-Analysis (RFC-004)")
    add_body_p(
        doc,
        "As conversations progress, incoming replies introduce modified agreements, shifted meeting dates, or changed urgency. "
        "Naively re-analyzing entire multi-turn thread histories on every incoming message triggers severe LLM token inflation, "
        "violates provider TPM quotas, and introduces high latency. RFC-004 establishes Priora's 3-Tier Analysis Freshness Protocol:\n"
        "• Layer 1 (Edge Client): Browser `localStorage` caches thread summaries with a 7-day rolling window, providing instant <10ms rendering upon opening.\n"
        "• Layer 2 (Server Database): PostgreSQL `Thread` records are valid if and only if `analyzedAt >= lastMessageAt`. If a newly synced message has `internalDate > analyzedAt`, the cache is invalidated.\n"
        "• Layer 3 (Concurrency Mutex): An in-memory `activeAnalysisMap = new Map<string, Promise<AISummary>>()` joins duplicate concurrent analysis requests into a single in-flight LLM call, discarding upon completion."
    )
    add_body_p(
        doc,
        "When an existing thread receives reply turn $N$, the system executes a Delta Synthesis Prompt instead of re-analyzing the whole corpus. "
        "The prompt feeds the prior 2-sentence executive brief, existing commitments, and exclusively the new incoming message #N. "
        "As demonstrated in Table 3.4, delta re-analysis delivers between 75% and 92% token savings compared to traditional re-analysis."
    )

    # Table 3.4
    p_tbl = doc.add_paragraph()
    format_paragraph(p_tbl, space_after=4, space_before=10, align=WD_ALIGN_PARAGRAPH.CENTER)
    p_tbl.paragraph_format.keep_with_next = True
    r_tbl = p_tbl.add_run("Table 3.4: Token Consumption Benchmark: Traditional Full Analysis vs. Delta Synthesis")
    r_tbl.font.name = 'Times New Roman'
    r_tbl.font.size = Pt(11)
    r_tbl.font.bold = True

    t6 = doc.add_table(rows=4, cols=4)
    t6.alignment = WD_TABLE_ALIGNMENT.CENTER
    t6.autofit = False
    t6.columns[0].width = Inches(1.6)
    t6.columns[1].width = Inches(2.0)
    t6.columns[2].width = Inches(1.8)
    t6.columns[3].width = Inches(1.0)

    t6_data = [
        ("Thread Conversation Depth", "Traditional Full Re-Analysis", "Priora Delta Re-Analysis", "Token Savings"),
        ("5 Messages (~1,200 words)", "~1,800 tokens", "~450 tokens", "75% reduction"),
        ("10 Messages (~2,500 words)", "~3,500 tokens", "~500 tokens", "85% reduction"),
        ("20 Messages (~5,000 words)", "~7,000 tokens", "~550 tokens", "92% reduction"),
    ]
    for r_idx, (c0, c1, c2, c3) in enumerate(t6_data):
        row = t6.rows[r_idx]
        for c_idx, val in enumerate([c0, c1, c2, c3]):
            cell = row.cells[c_idx]
            set_cell_padding(cell, top=25, bottom=25, left=50, right=50)
            p = cell.paragraphs[0]
            format_cell_p(p, align=WD_ALIGN_PARAGRAPH.CENTER if r_idx==0 else WD_ALIGN_PARAGRAPH.LEFT)
            r = p.add_run(val)
            r.font.name = 'Times New Roman'
            r.font.size = Pt(9.0 if r_idx>0 else 9.5)
            r.font.bold = (r_idx == 0 or c_idx == 0)
            if r_idx == 0:
                set_cell_background(cell, "EBF3FA")
                r.font.color.rgb = COLOR_HEADING
            else:
                r.font.color.rgb = COLOR_TEXT
    set_table_styling(t6)

    add_figure_image(
        doc,
        "fig_3_6_cache_lifecycle.png",
        "Figure 3.6: Three-Tier AI Cache Freshness and Delta Re-Analysis Protocol (RFC-004)",
        width_in=4.5
    )

    # 3.9 Scheduled Email Engine (RFC-001)
    add_heading_2(doc, "3.9 Scheduled Email Engine and Distributed Delivery Worker (RFC-001)")
    add_body_p(
        doc,
        "High-leverage executives frequently draft communications outside business hours (evenings, weekends) but require delivery "
        "aligned with recipient working hours. RFC-001 defines the Scheduled Email Engine (`src/lib/scheduled-email-service.ts`), "
        "governed by a deterministic 6-state lifecycle state machine: `DRAFT`, `SCHEDULED`, `SENDING`, `SENT`, `FAILED`, and `CANCELLED`. "
        "Table 3.5 outlines the formal transition validation matrix."
    )
    add_body_p(
        doc,
        "Exactly-once delivery is guaranteed through distributed concurrency locking using atomic Compare-And-Swap (CAS) database queries: "
        "`WHERE status = 'SCHEDULED' AND scheduledAt <= NOW()`. Due records are locked with `status = 'SENDING'`, `lockWorkerId`, and a 5-minute "
        "lease timestamp (`lockAcquiredAt`). To prevent duplicate dispatch during network timeouts, outbound messages embed deterministic "
        "RFC-2822 headers (`Message-ID: <priora-sched-{accountId}-{idempotencyKey}@priora.ai>`). If a worker crashes, a recovering worker "
        "checks the discoverable Message-ID against Gmail before dispatching, preventing duplicate dispatches under all failure modes."
    )

    # Table 3.5
    p_tbl = doc.add_paragraph()
    format_paragraph(p_tbl, space_after=4, space_before=10, align=WD_ALIGN_PARAGRAPH.CENTER)
    p_tbl.paragraph_format.keep_with_next = True
    r_tbl = p_tbl.add_run("Table 3.5: Deterministic State Transition Invariant Matrix for Scheduled Emails")
    r_tbl.font.name = 'Times New Roman'
    r_tbl.font.size = Pt(11)
    r_tbl.font.bold = True

    t7 = doc.add_table(rows=7, cols=4)
    t7.alignment = WD_TABLE_ALIGNMENT.CENTER
    t7.autofit = False
    t7.columns[0].width = Inches(1.4)
    t7.columns[1].width = Inches(1.4)
    t7.columns[2].width = Inches(1.0)
    t7.columns[3].width = Inches(2.6)

    t7_data = [
        ("Current State", "Target State", "Permitted?", "Transition Guard / Pre-condition"),
        ("DRAFT", "SCHEDULED", "YES", "scheduledAt > NOW() and valid recipient email."),
        ("SCHEDULED", "SENDING", "YES", "Atomic CAS: scheduledAt <= NOW() and lock acquired."),
        ("SCHEDULED", "CANCELLED", "YES", "User cancellation verified before worker lock."),
        ("SENDING", "SENT", "YES", "Gmail API 200 OK returned with message ID."),
        ("SENDING", "SCHEDULED", "YES", "Transient network error AND attempts < maxAttempts (3)."),
        ("CANCELLED", "SENDING", "FORBIDDEN", "Hard Guardrail: Cancelled messages can never be dispatched."),
    ]
    for r_idx, (c0, c1, c2, c3) in enumerate(t7_data):
        row = t7.rows[r_idx]
        for c_idx, val in enumerate([c0, c1, c2, c3]):
            cell = row.cells[c_idx]
            set_cell_padding(cell, top=25, bottom=25, left=50, right=50)
            p = cell.paragraphs[0]
            format_cell_p(p, align=WD_ALIGN_PARAGRAPH.CENTER if r_idx==0 else WD_ALIGN_PARAGRAPH.LEFT)
            r = p.add_run(val)
            r.font.name = 'Times New Roman'
            r.font.size = Pt(9.0 if r_idx>0 else 9.5)
            r.font.bold = (r_idx == 0 or c_idx == 0)
            if r_idx == 0:
                set_cell_background(cell, "EBF3FA")
                r.font.color.rgb = COLOR_HEADING
            else:
                r.font.color.rgb = COLOR_TEXT
    set_table_styling(t7)

    add_figure_image(
        doc,
        "fig_3_7_scheduled_lifecycle.png",
        "Figure 3.7: Scheduled Email Concurrency Control and Distributed State Machine Lifecycle (RFC-001)",
        width_in=4.5
    )

    # 3.10 Declarative Automation Rules (RFC-003)
    add_heading_2(doc, "3.10 Declarative Automation Rules Engine and Safety Guardrails (RFC-003)")
    add_body_p(
        doc,
        "Repetitive email workflows (absence notices, supplier confirmations, introductory scheduling inquiries) create severe "
        "operational drag. RFC-003 implements a type-safe Declarative Automation Rules Engine (`src/lib/automation-service.ts`). "
        "Rules are evaluated against newly synced threads using declarative condition clauses and action dispatchers (Table 3.6)."
    )
    add_body_p(
        doc,
        "To prevent catastrophic corporate blunders, automated actions (`SAFE_AUTO_SEND`) are protected by five enterprise safety guardrails:\n"
        "1. Loop Prevention Protocol: Inbound headers `no-reply@`, `mailer-daemon@`, `bounce`, and `notifications@` immediately abort all automation.\n"
        "2. Sentiment / Escalation Bailout: If AI sentiment analysis detects tension (`frustrated`, `urgent_complaint`, `legal_threat`), auto-replying is immediately blocked and downgraded to a manual review draft.\n"
        "3. Rate Limiter: Maximum threshold of 5 auto-sends per user per hour enforced via database aggregation.\n"
        "4. Recipient Domain Allowlisting: Auto-dispatching is restricted strictly to pre-approved corporate domains.\n"
        "5. 60-Second Grace Cancellation Window: Outbound auto-sends are queued into `ScheduledEmail` with a 60-second execution delay, allowing executive cancellation before delivery.\n"
        "6. Global Emergency Kill Switch: An in-memory and database toggle (`/api/automation/kill-switch`) freezes all active automation in <5ms."
    )

    # Table 3.6
    p_tbl = doc.add_paragraph()
    format_paragraph(p_tbl, space_after=4, space_before=10, align=WD_ALIGN_PARAGRAPH.CENTER)
    p_tbl.paragraph_format.keep_with_next = True
    r_tbl = p_tbl.add_run("Table 3.6: Declarative Automation Rule Conditions and Supported Operators")
    r_tbl.font.name = 'Times New Roman'
    r_tbl.font.size = Pt(11)
    r_tbl.font.bold = True

    t8 = doc.add_table(rows=6, cols=3)
    t8.alignment = WD_TABLE_ALIGNMENT.CENTER
    t8.autofit = False
    t8.columns[0].width = Inches(1.8)
    t8.columns[1].width = Inches(2.2)
    t8.columns[2].width = Inches(2.4)

    t8_data = [
        ("Evaluated Field", "Supported Comparison Operators", "Operational Application Example"),
        ("senderEmail / senderDomain", "EQUALS, NOT_EQUALS, CONTAINS, IN", "Match client domains or specific executive partners."),
        ("subject", "CONTAINS, STARTS_WITH, NOT_CONTAINS", "Filter project tags, e.g. '[URGENT]', 'Invoice', 'Q3 Board'."),
        ("priority / category", "EQUALS, IN", "Trigger actions on 'action_required' or 'urgent' threads."),
        ("urgencyScore", "GREATER_THAN, LESS_THAN", "Execute workflows when calculated urgency exceeds threshold (e.g. >= 80)."),
        ("sentiment", "EQUALS, NOT_EQUALS", "Bailout and block auto-replies if sentiment is 'frustrated' or 'urgent'."),
    ]
    for r_idx, (c0, c1, c2) in enumerate(t8_data):
        row = t8.rows[r_idx]
        for c_idx, val in enumerate([c0, c1, c2]):
            cell = row.cells[c_idx]
            set_cell_padding(cell, top=25, bottom=25, left=50, right=50)
            p = cell.paragraphs[0]
            format_cell_p(p, align=WD_ALIGN_PARAGRAPH.CENTER if r_idx==0 else WD_ALIGN_PARAGRAPH.LEFT)
            r = p.add_run(val)
            r.font.name = 'Times New Roman'
            r.font.size = Pt(9.0 if r_idx>0 else 9.5)
            r.font.bold = (r_idx == 0 or c_idx == 0)
            if r_idx == 0:
                set_cell_background(cell, "EBF3FA")
                r.font.color.rgb = COLOR_HEADING
            else:
                r.font.color.rgb = COLOR_TEXT
    set_table_styling(t8)

    add_figure_image(
        doc,
        "fig_3_8_automation_engine.png",
        "Figure 3.8: Declarative Email Automation Rules Engine with Enterprise Safety Guardrails (RFC-003)",
        width_in=4.5
    )

    # 3.11 Calendar Intelligence (RFC-002)
    add_heading_2(doc, "3.11 Google Calendar Free/Busy Intelligence Engine (RFC-002)")
    add_body_p(
        doc,
        "Meeting scheduling inquiries comprise a substantial portion of executive correspondence. RFC-002 establishes the "
        "Calendar Intelligence Engine (`src/lib/calendar-service.ts`). To protect sensitive executive schedules, Priora requests "
        "the least-privilege `calendar.freebusy` read-only OAuth scope. Queries to Google Calendar return solely busy timestamp intervals "
        "(`{ start: ISO, end: ISO }`) without reading meeting titles, attendees, or confidential descriptions."
    )
    add_body_p(
        doc,
        "The availability algorithm (`findAvailableMeetingSlots`) computes candidate meeting slots adhering to working hours "
        "(default 9:00 AM – 5:00 PM), skipping weekends, and inserting 15-minute buffer intervals before and after existing commitments. "
        "Timezones are dynamically normalized between the executive's IANA timezone and the counterparty's timezone. Calendar data "
        "is processed ephemerally in-memory: zero calendar event data is written to PostgreSQL disk. When a meeting is confirmed, "
        "the executive can insert the event via an explicit one-click prompt (`createCalendarEvent`), maintaining total user agency."
    )

    # 3.12 Workspace UI
    add_heading_2(doc, "3.12 Executive Workspace Interface and Three-Pane Layout")
    add_body_p(
        doc,
        "The user interface (`src/components/inbox/three-pane-workspace.tsx`) is structured as a high-density, three-pane command center "
        "optimized for high-velocity executive triage (Figure 3.9):\n"
        "• Pane 1 (Navigation Sidebar): Leftmost navigation drawer providing 1-click routing across Priority Inbox, Daily Briefing, Waiting-On Radar, Productivity Insights, Automation Rules, and Scheduled Outbox.\n"
        "• Pane 2 (Filterable Thread Feed): Central column displaying prioritized threads filtered by tab (`All`, `Urgent`, `Action Needed`, `VIP`). Each thread card presents sender initials, time stamp, unread indicator, dual-score urgency pill, category tag, and a 2-line preview.\n"
        "• Pane 3 (Thread Reader & Action Hub): Rightmost reading pane displaying the active thread conversation. Features the AI Brief banner pinned at top (executive tl;dr, key decision needed, recommended action, and XAI score explainability), the full conversation timeline with sanitized plaintext bodies, and the AI Draft Composer supporting 5 executive tone modes (`Concise`, `Formal`, `Direct Refusal`, `Request Call`, `Friendly`) with custom revision prompts and scheduled send controls."
    )

    add_figure_image(
        doc,
        "fig_3_9_workspace_layout.png",
        "Figure 3.9: High-Density Three-Pane Executive Workspace Interface Wireframe",
        width_in=4.5
    )

    # 3.13 API Specifications
    add_heading_2(doc, "3.13 API Specifications and Route Handlers Inventory")
    add_body_p(
        doc,
        "Priora exposes a clean, RESTful API architecture implemented co-located within Next.js Route Handlers (`src/app/api/`). "
        "All endpoints enforce tenant isolation by verifying the active Better Auth session header (`userId = session.user.id`). "
        "Table 3.7 presents the complete inventory of Priora's 16 production API routes."
    )

    # Table 3.7
    p_tbl = doc.add_paragraph()
    format_paragraph(p_tbl, space_after=4, space_before=10, align=WD_ALIGN_PARAGRAPH.CENTER)
    p_tbl.paragraph_format.keep_with_next = True
    r_tbl = p_tbl.add_run("Table 3.7: Complete Priora API Endpoint Routing Inventory and Protocol Specifications")
    r_tbl.font.name = 'Times New Roman'
    r_tbl.font.size = Pt(11)
    r_tbl.font.bold = True

    t9 = doc.add_table(rows=17, cols=4)
    t9.alignment = WD_TABLE_ALIGNMENT.CENTER
    t9.autofit = False
    t9.columns[0].width = Inches(2.0)
    t9.columns[1].width = Inches(0.8)
    t9.columns[2].width = Inches(2.2)
    t9.columns[3].width = Inches(1.4)

    t9_data = [
        ("Endpoint Route", "Method", "Primary Operational Purpose", "Auth & Invariants"),
        ("/api/auth/[...all]", "ALL", "Better Auth handler for Google OAuth 2.0 flow.", "Public / OAuth Redirect"),
        ("/api/gmail/sync", "POST", "Trigger incremental or forced mailbox delta sync.", "Session Auth Required"),
        ("/api/gmail/threads", "GET", "Fetch prioritized threads with cached AI summaries.", "Session Auth Required"),
        ("/api/gmail/action", "POST", "Execute thread action (archive, snooze, markRead).", "Session Auth Required"),
        ("/api/gmail/send", "POST", "Dispatch approved reply or new email via Gmail API.", "Session Auth Required"),
        ("/api/gmail/schedule", "POST", "Queue email for future delivery with UTC timestamp.", "Session Auth Required"),
        ("/api/gmail/schedule/process", "POST", "Background worker route executing due CAS dispatches.", "Worker Auth / Cron"),
        ("/api/ai/analyze", "POST", "Run Groq/Gemini extraction on a specific thread ID.", "Session Auth Required"),
        ("/api/ai/briefing", "GET", "Generate daily morning executive briefing agenda.", "Session Auth Required"),
        ("/api/ai/draft", "POST", "Generate tone-modulated contextual response draft.", "Session Auth Required"),
        ("/api/ai/summary", "GET", "Retrieve cached AI brief or run on-demand analysis.", "Session Auth Required"),
        ("/api/ai/insights", "GET", "Compute executive velocity and productivity metrics.", "Session Auth Required"),
        ("/api/ai/waiting-on", "GET", "Aggregate external counterparty deliverable bottlenecks.", "Session Auth Required"),
        ("/api/calendar/availability", "GET", "Calculate free meeting slots from Google FreeBusy.", "Session Auth Required"),
        ("/api/automation/rules", "GET/POST", "List, create, or toggle declarative automation rules.", "Session Auth Required"),
        ("/api/automation/kill-switch", "POST", "Engage or disengage global emergency kill switch.", "Session Auth Required"),
    ]
    for r_idx, (c0, c1, c2, c3) in enumerate(t9_data):
        row = t9.rows[r_idx]
        for c_idx, val in enumerate([c0, c1, c2, c3]):
            cell = row.cells[c_idx]
            set_cell_padding(cell, top=25, bottom=25, left=50, right=50)
            p = cell.paragraphs[0]
            format_cell_p(p, align=WD_ALIGN_PARAGRAPH.CENTER if r_idx==0 else WD_ALIGN_PARAGRAPH.LEFT)
            r = p.add_run(val)
            r.font.name = 'Times New Roman'
            r.font.size = Pt(8.5 if r_idx>0 else 9.5)
            r.font.bold = (r_idx == 0 or c_idx == 0)
            if r_idx == 0:
                set_cell_background(cell, "EBF3FA")
                r.font.color.rgb = COLOR_HEADING
            else:
                r.font.color.rgb = COLOR_TEXT
    set_table_styling(t9)

    # 3.14 Fault Tolerance & Retries
    add_heading_2(doc, "3.14 Fault Tolerance, Rate Limiting, and Retry Mechanisms")
    add_body_p(
        doc,
        "Network volatility and third-party API quotas require comprehensive resilience engineering:\n"
        "• AI Model Fallback: Groq chat calls (`callGroqChat`) cycle sequentially across candidate models (`openai/gpt-oss-20b`, `groq/compound-mini`, `qwen/qwen3.8-27b`) upon encountering HTTP 429 rate limit or 404 errors. If all candidates are busy, the system pauses 2.5s for TPM bucket replenishment before final retry.\n"
        "• Exponential Backoff with Jitter: Scheduled email dispatches implement exponential backoff: $T_{delay} = \\min(T_{max}, T_{base} \\times 2^{attempt-1}) + \\text{jitter}$, with a 20% random jitter factor preventing thundering herd problems.\n"
        "• Sync Cooldown Mutex: Inbox sync operations enforce a 10-minute cooldown window (`SYNC_COOLDOWN_MS = 600,000ms`), preventing redundant Gmail API calls while permitting explicit executive overrides via `force: true`."
    )

    # 3.15 Security & Retention
    add_heading_2(doc, "3.15 Data Security, Privacy Guardrails, and 15-Day Local Retention")
    add_body_p(
        doc,
        "To satisfy corporate governance standards, Priora enforces strict data privacy guardrails:\n"
        "• Rolling 15-Day Retention: Local PostgreSQL data is bounded by `cleanupExpiredLocalData(accountId, 15)`. Emails with `internalDate < NOW() - 15\\text{ days}` are purged, and threads with zero remaining emails are pruned. Gmail remains the permanent untouched archive.\n"
        "• Plain-Text Only Storage: HTML tracking pixels, tracking beacons, and JavaScript exploits are stripped during MIME parsing. Zero raw executable binaries are stored on application disk.\n"
        "• Zero AI Model Training: All inference calls transmit strict enterprise headers requesting zero-data-retention, ensuring executive correspondence is never utilized to train third-party foundation models.\n"
        "• Human-in-the-Loop Guarantee: No manual message is ever dispatched without explicit human review and confirmation."
    )

    # 3.16 Tech Stack Matrix
    add_heading_2(doc, "3.16 Comprehensive Technology Stack Matrix")
    add_body_p(
        doc,
        "Table 3.8 provides a consolidated technical inventory of all frameworks, libraries, runtimes, and external APIs implemented in Priora."
    )

    # Table 3.8
    p_tbl = doc.add_paragraph()
    format_paragraph(p_tbl, space_after=4, space_before=10, align=WD_ALIGN_PARAGRAPH.CENTER)
    p_tbl.paragraph_format.keep_with_next = True
    r_tbl = p_tbl.add_run("Table 3.8: Comprehensive Technology Stack, Versioning, and Architectural Justifications")
    r_tbl.font.name = 'Times New Roman'
    r_tbl.font.size = Pt(11)
    r_tbl.font.bold = True

    t10 = doc.add_table(rows=10, cols=4)
    t10.alignment = WD_TABLE_ALIGNMENT.CENTER
    t10.autofit = False
    t10.columns[0].width = Inches(1.5)
    t10.columns[1].width = Inches(1.0)
    t10.columns[2].width = Inches(2.1)
    t10.columns[3].width = Inches(2.0)

    t10_data = [
        ("Layer / Component", "Version", "Implemented Technology", "Architectural Justification"),
        ("Core Web Framework", "16.2.12", "Next.js (App Router)", "React Server Components, edge co-location, Turbopack bundling."),
        ("Frontend Library", "19.2.4", "React 19", "Concurrent rendering, selective hydration of workspace islands."),
        ("Design System", "v4.x", "Tailwind CSS + PostCSS", "Modern CSS-first engine, dark/light themes, zero runtime overhead."),
        ("Relational Database", "v16", "Neon Serverless PostgreSQL", "Decoupled compute/storage, branching, auto-scaling pool."),
        ("ORM & Client", "v7.9.1", "Prisma ORM + @prisma/adapter-pg", "Strict type generation, native pg.Pool connection pooling."),
        ("Authentication", "v1.6.25", "Better Auth", "Multi-scope Google OAuth 2.0, secure sessions, refresh token lifecycle."),
        ("AI Inference LPU", "Cloud API", "Groq (openai/gpt-oss-20b)", "Sub-400ms structured JSON completions on LPU silicon."),
        ("AI Fallback Engine", "^2.18.0", "Google Gemini 2.0 / GenAI SDK", "High-reasoning multimodal failover for complex email threads."),
        ("Forms & Schema", "3.24.2", "Zod + React Hook Form", "Runtime schema parsing and type-safe client form validation."),
    ]
    for r_idx, (c0, c1, c2, c3) in enumerate(t10_data):
        row = t10.rows[r_idx]
        for c_idx, val in enumerate([c0, c1, c2, c3]):
            cell = row.cells[c_idx]
            set_cell_padding(cell, top=25, bottom=25, left=50, right=50)
            p = cell.paragraphs[0]
            format_cell_p(p, align=WD_ALIGN_PARAGRAPH.CENTER if r_idx==0 else WD_ALIGN_PARAGRAPH.LEFT)
            r = p.add_run(val)
            r.font.name = 'Times New Roman'
            r.font.size = Pt(9 if r_idx>0 else 10)
            r.font.bold = (r_idx == 0 or c_idx == 0)
            if r_idx == 0:
                set_cell_background(cell, "EBF3FA")
                r.font.color.rgb = COLOR_HEADING
            else:
                r.font.color.rgb = COLOR_TEXT
    set_table_styling(t10)

    # 3.17 Development Workflow
    add_heading_2(doc, "3.17 Development Workflow and Issue Milestone Progression")
    add_body_p(
        doc,
        "Priora was engineered using a rigorous issue-driven development workflow, tracked across Git commits and architecture RFCs. "
        "The project evolved through five major architectural milestones:\n"
        "• Milestone 1 (Scheduled Email Architecture): Encompassed Issues #1 through #4, producing RFC-001, compose date-time pickers, background delivery workers, and outbox management.\n"
        "• Milestone 2 (Google Calendar Intelligence): Encompassed Issues #5 through #8, producing RFC-002, FreeBusy query engines, AI meeting availability reply generators, and one-click calendar event insertion.\n"
        "• Milestone 3 (Automated Replies & Workflow Automation): Encompassed Issues #9 through #12, producing RFC-003, automatic AI draft generation on rules, multi-layer safe auto-send guardrails, and transparency audit logs.\n"
        "• Milestone 4 (Advanced Email Intelligence): Encompassed Issues #13 through #16, producing multi-party commitment extraction, cross-thread relationship context, explainable priority scoring, and RFC-004 delta re-analysis.\n"
        "• Milestone 5 (Executive Operations & Insights): Encompassed Issues #17 through #20, delivering executive follow-up intelligence, waiting-on dependency radars, decision agenda briefings, and privacy-preserving productivity insights."
    )

    doc.add_page_break()

print("Chapter 3 compiled.")
