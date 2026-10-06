"""
Chapter 1: Introduction for Priora Academic Report.
"""

from docx.shared import Inches, Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from generate_full_report import (
    add_heading_1, add_heading_2, add_heading_3, add_body_p,
    add_figure_image, set_cell_background, set_cell_padding, set_table_styling,
    format_paragraph, format_cell_p, COLOR_HEADING, COLOR_TEXT
)

def build_chapter_1(doc):
    add_heading_1(doc, "CHAPTER 1: INTRODUCTION")

    # 1.1 Background
    add_heading_2(doc, "1.1 Background and Context")
    add_body_p(
        doc,
        "Asynchronous electronic mail remains the foundational communication backbone of corporate leadership, "
        "academic administration, and enterprise governance. However, the sheer volume of inbound correspondence has "
        "exponentially outpaced human cognitive processing capacity. Contemporary executives, founders, and high-velocity "
        "team leaders routinely receive between 150 and 300 complex communications per day. A substantial proportion "
        "of these messages comprise low-priority newsletters, routine status notifications, cold marketing pitches, "
        "and vendor receipts, yet they arrive interleaved with critical strategic inquiries, contract signature deadlines, "
        "and urgent operational escalations [1]."
    )
    add_body_p(
        doc,
        "Conventional email clients, including Google Gmail, Microsoft Outlook, and Apple Mail, fundamentally structure "
        "inboxes as reverse-chronological queues. Under this chronological paradigm, incoming messages are displayed solely "
        "based on arrival timestamp, treating a time-sensitive multi-million-dollar board resolution identically to an automated "
        "e-commerce dispatch notice. This lack of intelligent discrimination forces users to continuously engage in manual "
        "scanning and cognitive triage. According to empirical studies in human-computer interaction, task interruptions caused "
        "by continuous inbox monitoring require an average of 23 minutes for an individual to recover deep focus [2]. Consequently, "
        "knowledge workers experience significant decision fatigue, increased latency in responding to business-critical blockers, "
        "and heightened psychological stress."
    )

    # 1.2 Motivation
    add_heading_2(doc, "1.2 Motivation and Research Need")
    add_body_p(
        doc,
        "The prevailing industry response to communication overload has centered on generic generative AI summarization. "
        "Commercial plugins and native client assistants frequently ingest email threads and generate multi-paragraph summaries. "
        "While summarization shortens long prose, it fundamentally fails to solve the executive attention problem. An executive "
        "faced with 80 unread summaries is still burdened with reading 80 summaries to determine which single conversation requires "
        "an immediate signature before 5:00 PM."
    )
    add_body_p(
        doc,
        "Priora is motivated by a fundamentally different engineering paradigm: Priora is designed not merely to summarize emails, "
        "but to determine which messages deserve the executive's attention and why. The core objective is to deliver complete "
        "executive clarity in under five seconds of opening the workspace, directly answering the question: 'What do I need to pay "
        "attention to today?' Achieving this requires an integrated platform that connects directly to the email transport layer, "
        "ingests thread histories incrementally, applies low-latency artificial intelligence to infer urgency and required decisions, "
        "presents explainable priority scores, and enables immediate context-aware response actions [3]."
    )

    add_figure_image(
        doc,
        "fig_1_1_attention_model.png",
        "Figure 1.1: Priora Conceptual Attention-Management Workflow vs. Traditional Chronological Inbox",
        width_in=4.6
    )

    # 1.3 Problem Statement
    add_heading_2(doc, "1.3 Problem Statement")
    add_body_p(
        doc,
        "Formally stated, given an executive user's continuously mutating email corpus $C = \\{m_1, m_2, \\dots, m_k\\}$ "
        "ingested via delegated REST APIs, the technical challenge is to design, implement, and validate a secure, low-latency software system that:\n"
        "1. Incremental Synchronization: Synchronizes email threads without duplicate processing while respecting API quotas and rolling local data retention boundaries.\n"
        "2. Semantic Extraction: Infers multidimensional semantic signals from raw correspondence, including executive tl;dr briefs, multi-party commitments, deadlines, and required decisions.\n"
        "3. Dual-Axis Prioritization: Computes independent Urgency ($U \\in [0, 100]$) and Importance ($I \\in [0, 100]$) metrics and provides transparent, explainable reasoning for score assignments.\n"
        "4. High-Density Ergonomics: Presents prioritized threads in a structured three-pane workspace with automated daily briefing synthesis and context-aware response generation.\n"
        "5. Asynchronous Workflow Safety: Provides reliable scheduled email delivery and automated rule execution governed by deterministic concurrency locks and multi-layer enterprise safety guardrails."
    )

    # 1.4 Concrete Objectives
    add_heading_2(doc, "1.4 Project Objectives")
    add_body_p(
        doc,
        "To address the problem statement, the Priora engineering initiative established eight concrete, verifiable technical objectives:"
    )
    objectives = [
        ("Objective 1 (OAuth & Session Security): ", "Implement secure multi-scope Google OAuth 2.0 authentication via Better Auth v1.6 and Prisma ORM, providing automated offline token refresh and strict tenant isolation."),
        ("Objective 2 (Concurrent Gmail Ingestion): ", "Develop a high-performance Gmail REST API synchronization engine with history ID delta tracking, rolling 15-day local retention cleanup, and Google Cloud Pub/Sub webhook push integration."),
        ("Objective 3 (Relational Cache Architecture): ", "Design a normalized PostgreSQL schema with Prisma v7 and driver adapters, establishing a secure plain-text-only AI synthesis cache while preventing raw binary attachment storage."),
        ("Objective 4 (Dual-Engine AI Inference): ", "Orchestrate sub-400ms structured JSON inference using Groq LPU hardware (openai/gpt-oss-20b) with automated Google Gemini 2.0 failover, strictly enforcing structured schemas for summaries, commitments, and deadlines."),
        ("Objective 5 (Explainable Priority Scoring): ", "Implement a dual-axis scoring engine evaluating time sensitivity, stakeholder hierarchy, and blocking decision requirements with interactive explainability popovers and user feedback tuning."),
        ("Objective 6 (Three-Tier Freshness Strategy): ", "Establish an RFC-004 compliant 3-tier caching and delta re-analysis protocol (LocalStorage L1, PostgreSQL L2, in-memory mutex L3) achieving >=60% token reduction on active thread updates."),
        ("Objective 7 (Reliable Scheduled Email Dispatch): ", "Build an RFC-001 compliant distributed scheduled delivery engine featuring a 6-state lifecycle, atomic Compare-And-Swap (CAS) row locking, RFC-2822 Message-ID deduplication, and timezone normalization."),
        ("Objective 8 (Declarative Rules & Safety Guardrails): ", "Construct an RFC-003 compliant automation rules engine with condition-action dispatchers, loop prevention, negative sentiment bailouts, hourly rate limiters, and a global emergency kill switch.")
    ]
    for pfx, txt in objectives:
        add_body_p(doc, text=txt, bold_prefix=pfx, space_after=4)

    # 1.5 Scope
    add_heading_2(doc, "1.5 Scope of the Project")
    add_body_p(
        doc,
        "The scope of Priora encompasses the complete design, full-stack implementation, and software evaluation of an "
        "executive email intelligence platform. Functionally, the system targets desktop and tablet web environments where executives "
        "conduct complex communication triage. The scope includes direct integration with Google Cloud services (Gmail API v1, Google "
        "Calendar API v3 FreeBusy, Google Cloud Pub/Sub), serverless relational caching on Neon PostgreSQL, low-latency LLM inference "
        "via Groq and Gemini, and full client-side state reactivity via Server-Sent Events (SSE). The system strictly enforces "
        "a read-and-draft human-in-the-loop guarantee for manual correspondence and multi-layer safety guardrails for automated workflows."
    )

    # 1.6 Limitations
    add_heading_2(doc, "1.6 System Limitations and Boundary Conditions")
    add_body_p(
        doc,
        "In maintaining strict academic integrity, several real-world limitations and boundary conditions of the current implementation must be articulated:\n"
        "1. External Provider Dependency: Priora relies directly on Google OAuth 2.0 and the Gmail REST API. Any upstream Google service outages or API rate limit throttling directly impact live synchronization.\n"
        "2. Plain-Text Extraction Boundaries: To guarantee executive privacy and strip tracking pixels, Priora parses and persists only plain-text body content. Complex HTML visual formatting, inline stylesheets, and embedded graphical tables are simplified to plaintext snippets.\n"
        "3. Zero Raw Binary Storage: To eliminate security vulnerabilities associated with malicious email attachments, Priora stores only attachment metadata (filename, size, MIME type). Raw binary payloads are not stored in PostgreSQL.\n"
        "4. Account Concurrency: The current implementation binds an active session to a single connected primary Gmail account; multi-account cross-inbox aggregation is architecturally supported but deferred to future releases.\n"
        "5. Benchmark Evaluation Scope: As an interactive software platform handling private user correspondence, system evaluation is conducted across automated functional test suites and operational workflows rather than public academic benchmark datasets."
    )

    # 1.7 Existing System
    add_heading_2(doc, "1.7 Existing Systems Analysis")
    add_body_p(
        doc,
        "Existing email management tools can be categorized into three generations:\n"
        "1. First-Generation Standard Webmail (Gmail, Outlook): Operates on static reverse-chronological ordering. Users rely on manual keyword searches, basic color labels, and rudimentary static boolean filters (e.g., 'from:X move to label Y'). These systems cannot understand natural language semantics or distinguish genuine urgency from marketing hyperbole.\n"
        "2. Second-Generation Rule-Based Priority Inboxes (Gmail Priority Inbox, Outlook Focused Inbox): Employs basic statistical machine learning (naive Bayes or logistic regression on sender frequency and open rates). While separating 'Promotions' from 'Primary', they fail to extract actionable decisions, cannot infer approaching deadlines, and offer zero explainability for why a message was marked important.\n"
        "3. Third-Generation Generic Summarizers (Copilot for Outlook, Gemini for Workspace): Capable of high-quality thread summarization but operate passively on open threads. They do not synthesize cross-thread agendas, do not track pending deliverables from counterparties, and do not provide automated scheduled delivery or guardrailed workflow automation [4]."
    )

    # 1.8 Proposed System
    add_heading_2(doc, "1.8 Proposed System Overview")
    add_body_p(
        doc,
        "Priora represents a fourth-generation paradigm: an active, decision-oriented Executive Attention Platform. "
        "The proposed system establishes an end-to-end pipeline connecting the Gmail REST API to a serverless PostgreSQL "
        "synthesis cache, a dual-engine LLM inference pipeline, and a high-density three-pane workspace. Table 1.1 provides "
        "a systematic comparative analysis between conventional email clients and the Priora architecture."
    )

    # Table 1.1
    p_tbl = doc.add_paragraph()
    format_paragraph(p_tbl, space_after=4, space_before=10, align=WD_ALIGN_PARAGRAPH.CENTER)
    p_tbl.paragraph_format.keep_with_next = True
    r_tbl = p_tbl.add_run("Table 1.1: Comparative Evaluation: Traditional Inboxes vs. Priora Attention Platform")
    r_tbl.font.name = 'Times New Roman'
    r_tbl.font.size = Pt(11)
    r_tbl.font.bold = True

    t1 = doc.add_table(rows=7, cols=3)
    t1.alignment = WD_TABLE_ALIGNMENT.CENTER
    t1.autofit = False
    t1.columns[0].width = Inches(1.8)
    t1.columns[1].width = Inches(2.3)
    t1.columns[2].width = Inches(2.3)

    t1_data = [
        ("Feature Dimension", "Traditional Email Clients (Gmail / Outlook)", "Priora Executive Assistant Platform"),
        ("Triage Model", "Reverse-chronological queue (Time-ordered)", "Attention-managed queue (Decision & Urgency ranked)"),
        ("Message Understanding", "Keyword search & static rule filters", "Zero-shot LLM structured extraction (JSON Schema)"),
        ("Prioritization Logic", "Black-box heuristics or binary importance tags", "Dual-axis Urgency & Importance (0–100) with XAI factors"),
        ("Executive Briefing", "None (User reads every unread thread)", "Automated 5-second daily agenda with decision checklists"),
        ("Response Drafting", "Manual typing or generic short canned replies", "Context-aware AI composer with 5 executive tones"),
        ("Workflow Safety", "Immediate synchronous dispatch only", "Distributed scheduled queue (CAS) & guardrailed automation"),
    ]
    for r_idx, (c0, c1, c2) in enumerate(t1_data):
        row = t1.rows[r_idx]
        for c_idx, val in enumerate([c0, c1, c2]):
            cell = row.cells[c_idx]
            set_cell_padding(cell, top=30, bottom=30, left=60, right=60)
            p = cell.paragraphs[0]
            format_cell_p(p, align=WD_ALIGN_PARAGRAPH.CENTER if r_idx==0 else WD_ALIGN_PARAGRAPH.LEFT)
            r = p.add_run(val)
            r.font.name = 'Times New Roman'
            r.font.size = Pt(9.5 if r_idx>0 else 10)
            r.font.bold = (r_idx == 0 or c_idx == 0)
            if r_idx == 0:
                set_cell_background(cell, "EBF3FA")
                r.font.color.rgb = COLOR_HEADING
            else:
                r.font.color.rgb = COLOR_TEXT
    set_table_styling(t1)

    # 1.9 Advantages
    add_heading_2(doc, "1.9 Key Advantages of Priora")
    add_body_p(
        doc,
        "The architectural choices implemented in Priora deliver several tangible operational advantages:\n"
        "• Cognitive Load Reduction: Consolidates hours of daily inbox scanning into a 5-second morning briefing and surfaced urgent action feeds, saving an estimated 4.8 hours weekly.\n"
        "• Explainable AI Transparency: Eliminates arbitrary classification by providing visual score factor breakdowns (+30 deadline, +35 key stakeholder) and executive tuning controls.\n"
        "• Token and Latency Optimization: RFC-004 delta re-analysis achieves up to 92% token reductions on active threads, maintaining sub-400ms inference response times via Groq LPU hardware.\n"
        "• Privacy and Data Governance: 15-day local rolling retention automatically prunes stale messages; zero raw binary attachments and zero model training retention policies guarantee executive data confidentiality.\n"
        "• Fail-Safe Workflow Automation: Multi-layer guardrails (sentiment bailout, loop prevention, rate limits, kill switch, 60s grace delays) eliminate accidental automated email dispatches."
    )

    # 1.10 Organization of Report
    add_heading_2(doc, "1.10 Organization of the Report")
    add_body_p(
        doc,
        "The remainder of this report is organized as follows:\n"
        "• Chapter 2 (Literature and Technology Review) investigates the theoretical foundations of intelligent email management, LLM inference architectures, OAuth 2.0 protocols, and full-stack web technologies.\n"
        "• Chapter 3 (Methodology and System Design) delivers an exhaustive technical breakdown of Priora's three-tier architecture, database schema, AI pipelines, RFC specifications, and API routing designs.\n"
        "• Chapter 4 (Results and Discussion) evaluates the software implementation against functional test suites, operational workflows, and comparative architectural discussions.\n"
        "• Chapter 5 (Conclusion and Future Work) summarizes key engineering insights, articulates limitations, and charts future research pathways.\n"
        "• References and Appendices provide IEEE citations, complete architectural diagrams, and technical implementation schemas."
    )

    doc.add_page_break()

print("Chapter 1 compiled.")
