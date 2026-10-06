"""
Chapter 2: Literature and Technology Review for Priora Academic Report.
"""

from docx.shared import Inches, Pt
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from generate_full_report import (
    add_heading_1, add_heading_2, add_heading_3, add_body_p,
    add_figure_image, set_cell_background, set_cell_padding, set_table_styling,
    format_paragraph, format_cell_p, COLOR_HEADING, COLOR_TEXT
)

def build_chapter_2(doc):
    add_heading_1(doc, "CHAPTER 2: LITERATURE AND TECHNOLOGY REVIEW")

    # 2.1 Intelligent Email Management
    add_heading_2(doc, "2.1 Intelligent Email Management and Cognitive Load")
    add_body_p(
        doc,
        "The phenomenon of digital email overload was first formalized by Thomas and Bostrom [1], who recognized that "
        "asynchronous messaging systems lack inherent flow control mechanisms, enabling sender costs to approach zero while "
        "receiver cognitive costs scale linearly with inbound volume. In a landmark workplace study, Mark et al. [2] demonstrated "
        "that workers fragmented by frequent email checking exhibit elevated heart rates, acute psychological stress, and reduced "
        "analytical productivity. They observed that individuals switch tasks every 3 minutes on average, with email triage constituting "
        "the single largest source of external cognitive disruption. Intelligent email management systems must therefore function as "
        "cognitive filters, shielding executive attention by transforming raw communication streams into structured, prioritized agendas."
    )

    # 2.2 Classification & Prioritization
    add_heading_2(doc, "2.2 Email Classification and Prioritization Approaches")
    add_body_p(
        doc,
        "Early research into automated email classification relied predominantly on statistical text categorization techniques, "
        "including Naive Bayes classifiers, Support Vector Machines (SVM), and k-Nearest Neighbors [5]. Cohen et al. [6] pioneered "
        "the 'Email as Activity Management' paradigm, demonstrating that messages represent implicit speech acts (requests, commitments, "
        "proposals, or informational updates). While classical machine learning algorithms achieved high accuracy in coarse-grained "
        "spam filtering, they proved fundamentally inadequate for nuanced priority ranking. Static classifiers fail to capture temporal "
        "urgency, multi-party negotiation context, and conversational sentiment, treating a polite deadline reminder as indistinguishable "
        "from routine status correspondence."
    )

    # 2.3 NLP in Asynchronous Correspondence
    add_heading_2(doc, "2.3 Natural Language Processing in Asynchronous Correspondence")
    add_body_p(
        doc,
        "The application of modern Natural Language Processing (NLP) to email involves distinct domain-specific challenges, including "
        "nested quotation markers, informal abbreviations, trailing signature blocks, and implicit temporal expressions [7]. Traditional "
        "Named Entity Recognition (NER) models trained on formal news corpora often fail on conversational email threads. Recent advances "
        "in transformer-based language representations (Vaswani et al. [8]) demonstrated that bidirectional self-attention mechanisms "
        "can resolve long-range dependencies across multi-turn exchanges, enabling accurate extraction of participants, commitments, "
        "and temporal deadlines from messy body text."
    )

    # 2.4 Generative AI & LLMs
    add_heading_2(doc, "2.4 Generative AI and Large Language Model Inference")
    add_body_p(
        doc,
        "The advent of instruction-tuned Large Language Models (LLMs) (Brown et al. [9]; OpenAI [10]) has revolutionized automated "
        "text understanding. Unlike supervised classifiers that require thousands of labeled domain examples, modern LLMs exhibit "
        "zero-shot and few-shot semantic extraction capabilities. However, deploying generative models in enterprise email workflows "
        "introduces three critical challenges: non-deterministic prose outputs, hallucination risks, and response latency. In executive "
        "settings, free-form prose summaries are difficult to parse algorithmically. Consequently, the state of the art has transitioned "
        "toward constrained JSON Schema decoding, forcing the model's output distribution to conform strictly to pre-defined relational types."
    )

    # 2.5 Fast LPU Inference Architectures
    add_heading_2(doc, "2.5 Fast LPU Inference Architectures and Model Failover")
    add_body_p(
        doc,
        "Traditional GPU clusters running large language models exhibit variable inference latencies ranging from 1.5 to 5.0 seconds "
        "per query, which disrupts interactive web workflows. To overcome this limitation, Language Processing Units (LPUs) pioneered "
        "by Groq [11] employ deterministic Tensor Streaming Architectures (TSA), delivering generation speeds exceeding 300 to 500 "
        "tokens per second. Running models such as openai/gpt-oss-20b or groq/compound-mini on LPUs reduces end-to-end extraction "
        "latency to sub-400ms. To guarantee high availability against provider rate limits (HTTP 429), modern systems pair primary "
        "LPU endpoints with secondary multimodal models, such as Google Gemini 2.0 Flash [12], which provides robust reasoning fallbacks."
    )

    add_figure_image(
        doc,
        "fig_2_1_system_architecture.png",
        "Figure 2.1: High-Level Three-Tier Full-Stack System Architecture (Client, Next.js Engine, Neon PostgreSQL, External APIs)",
        width_in=4.6
    )

    # 2.6 Context Window Engineering
    add_heading_2(doc, "2.6 Context Window Engineering and Token Budgeting")
    add_body_p(
        doc,
        "While modern foundation models boast context windows spanning 128k to 1M tokens, naively transmitting complete email thread "
        "histories produces severe performance and economic penalties [13]. Inbound email threads frequently carry redundant HTML "
        "boilerplate, base64 tracking pixels, nested duplicate quotes, and lengthy legal disclaimers. Ingesting uncompressed threads "
        "causes rapid Token-Per-Minute (TPM) quota exhaustion and inflates operational API costs. Effective context window engineering "
        "requires intelligent message windowing (focusing on the latest $N$ turns), plain-text sanitization, and structured delta "
        "prompting to achieve bounded sub-500-token payloads [14]."
    )

    # 2.7 Gmail REST API & Sync
    add_heading_2(doc, "2.7 Gmail REST API and Incremental Synchronization Protocols")
    add_body_p(
        doc,
        "Google's Gmail REST API v1 provides programmatically robust, authenticated access to mailbox resources [15]. Traditional "
        "polling architectures that repeatedly fetch full message lists violate Google Cloud API quotas and introduce multi-second "
        "polling latency. To optimize data transfer, the Gmail API incorporates History IDs, an monotonically increasing integer "
        "representing mailbox mutation states. By persisting the most recent `lastHistoryId`, an application can invoke "
        "`users.history.list()` to fetch exclusively the delta changes (messages added, labels modified) occurring since the prior sync [16]."
    )

    # 2.8 OAuth 2.0 Security
    add_heading_2(doc, "2.8 OAuth 2.0 Multi-Scope Delegation and Token Lifecycle")
    add_body_p(
        doc,
        "Delegated access to enterprise correspondence requires rigorous adherence to the OAuth 2.0 authorization framework (RFC 6749 [17]). "
        "Modern security architectures enforce the Principle of Least Privilege: requesting only necessary scopes "
        "(`gmail.readonly`, `gmail.modify`, `gmail.send`) rather than broad mailbox administrative rights. Managing the OAuth token "
        "lifecycle requires secure offline access types with long-lived refresh tokens. To prevent user disruption during active sessions, "
        "the application must execute proactive token verification, automatically refreshing expiring short-lived access tokens "
        "60 seconds prior to expiration [18]."
    )

    # 2.9 Next.js 16 & React 19
    add_heading_2(doc, "2.9 Modern Full-Stack Architectures (Next.js 16 & React 19)")
    add_body_p(
        doc,
        "Contemporary web engineering has converged toward unified full-stack frameworks that combine server-side rendering, "
        "asynchronous edge computation, and declarative client state. Next.js 16 (built on React 19) introduces the App Router paradigm, "
        "leveraging React Server Components (RSC) to execute database queries directly on the server while streaming HTML chunks to the "
        "browser [19]. This eliminates client-side waterfall requests and significantly accelerates Largest Contentful Paint (LCP). "
        "Coupled with Tailwind CSS v4's high-performance CSS engine, the framework enables high-density, theme-aware executive interfaces [20]."
    )

    # Table 2.1
    p_tbl = doc.add_paragraph()
    format_paragraph(p_tbl, space_after=4, space_before=10, align=WD_ALIGN_PARAGRAPH.CENTER)
    p_tbl.paragraph_format.keep_with_next = True
    r_tbl = p_tbl.add_run("Table 2.1: Comparative Analysis of Full-Stack Web Technologies for Intelligence Dashboards")
    r_tbl.font.name = 'Times New Roman'
    r_tbl.font.size = Pt(11)
    r_tbl.font.bold = True

    t2 = doc.add_table(rows=5, cols=4)
    t2.alignment = WD_TABLE_ALIGNMENT.CENTER
    t2.autofit = False
    t2.columns[0].width = Inches(1.5)
    t2.columns[1].width = Inches(1.6)
    t2.columns[2].width = Inches(1.6)
    t2.columns[3].width = Inches(1.7)

    t2_data = [
        ("Architecture Layer", "Traditional SPA (React/Vite)", "Multi-Page App (Django/Flask)", "Modern Framework (Next.js 16 / React 19)"),
        ("Rendering Strategy", "Client-Side Rendering (CSR)", "Server-Side Template (SSR)", "Hybrid Server Components + Client Islands"),
        ("API Architecture", "Separate REST/GraphQL backend", "Monolithic internal endpoints", "Co-located Next.js Route Handlers (Edge/Node)"),
        ("Data Fetching", "Client waterfalls with useEffect", "Blocking synchronous page load", "Parallel server fetch with zero-bundle-size RSC"),
        ("Client Hydration", "Full DOM hydration required", "Zero hydration (static pages)", "Selective hydration of interactive 3-pane islands"),
    ]
    for r_idx, (c0, c1, c2, c3) in enumerate(t2_data):
        row = t2.rows[r_idx]
        for c_idx, val in enumerate([c0, c1, c2, c3]):
            cell = row.cells[c_idx]
            set_cell_padding(cell, top=30, bottom=30, left=50, right=50)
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
    set_table_styling(t2)

    # 2.10 Prisma ORM & PostgreSQL
    add_heading_2(doc, "2.10 Prisma ORM, Driver Adapters, and Serverless PostgreSQL")
    add_body_p(
        doc,
        "Relational data persistence in serverless environments faces connection saturation bottlenecks when ephemeral function "
        "instances establish unpooled database connections. Neon Serverless PostgreSQL decouples compute from storage, offering "
        "instant branchability and horizontal scaling [21]. Prisma ORM v7 introduces modular Driver Adapters (`@prisma/adapter-pg`), "
        "enabling Prisma Client to route queries through a persistent `pg.Pool` connection pool with SSL compatibility flags (`uselibpqcompat=true`). "
        "This architecture guarantees strict type safety across database operations while preventing connection exhaustion [22]."
    )

    # 2.11 Real-Time Streaming
    add_heading_2(doc, "2.11 Real-Time Event Streaming: SSE vs WebSockets")
    add_body_p(
        doc,
        "Real-time reactivity in webmail interfaces requires pushing inbound email notifications to active client sessions immediately "
        "upon arrival. While WebSockets (RFC 6455) provide bi-directional framing, they require complex persistent connection state "
        "management and stateful proxy infrastructure [23]. Conversely, Server-Sent Events (SSE) (W3C Recommendation [24]) operate "
        "over standard HTTP, providing lightweight, unidirectional server-to-client event streaming. SSE natively supports automatic "
        "client reconnection, cross-tab multiplexing, and standard HTTP/2 multiplexing, making it the superior protocol for push-notifying "
        "inbox delta updates."
    )

    # 2.12 Decision Support & HITL
    add_heading_2(doc, "2.12 Decision Support Systems and Human-in-the-Loop Safeguards")
    add_body_p(
        doc,
        "Autonomous AI systems operating in high-stakes corporate communication pose severe organizational risks if permitted to "
        "dispatch messages without verification. Parasuraman et al. [25] established a theoretical taxonomy of automation levels, "
        "arguing that critical communication requires a Human-in-the-Loop (HITL) architecture where AI assists in analysis, "
        "filtering, and preliminary drafting, while the final execution decision remains strictly under human discretion [26]. "
        "Systems that violate this principle risk catastrophic reputational damage from erroneous statements or unintentional commitments."
    )

    # 2.13 Explainable AI (XAI)
    add_heading_2(doc, "2.13 Explainable AI (XAI) in Automated Prioritization")
    add_body_p(
        doc,
        "Machine learning models often function as opaque black boxes, assigning priority scores without providing interpretable "
        "justifications. In executive environments, trust is paramount; an executive will not rely on an AI filter that silently hides "
        "messages without explaining why [27]. Explainable Artificial Intelligence (XAI) principles dictate that algorithmic recommendations "
        "must provide human-interpretable rationale. By deconstructing priority scores into visible contributing factors (e.g., time proximity, "
        "sender authority, decision requirement) and providing direct tuning mechanisms, systems achieve verifiable algorithmic transparency [28]."
    )

    # 2.14 Technology Gap
    add_heading_2(doc, "2.14 Technology Gap Analysis and Architectural Justification")
    add_body_p(
        doc,
        "A critical synthesis of existing literature and commercial platforms reveals a clear technology gap: existing tools are either "
        "passive chronological readers, rule-based filters with zero semantic comprehension, or isolated text summarizers lacking workflow "
        "integration. No single existing platform integrates incremental Gmail delta sync, sub-second LPU structured inference, dual-axis "
        "explainable priority scoring, distributed scheduled delivery, and guardrailed automation into a unified, privacy-preserving "
        "executive workspace. Priora directly fills this gap through an end-to-end full-stack architecture engineered specifically for "
        "high-leverage attention management."
    )

    doc.add_page_break()

print("Chapter 2 compiled.")
