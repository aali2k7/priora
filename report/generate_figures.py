"""
Generate publication-quality architectural figures for the Priora Academic Project Report.
Uses matplotlib with clean typography, high DPI, and professional color grading.
"""

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.patches as patches
import numpy as np
import os

FIGURES_DIR = os.path.join(os.path.dirname(__file__), "figures")
os.makedirs(FIGURES_DIR, exist_ok=True)

# Common styling
plt.rcParams['font.sans-serif'] = 'Helvetica, Arial, DejaVu Sans'
plt.rcParams['font.family'] = 'sans-serif'
plt.rcParams['figure.autolayout'] = True

def fig_1_1_attention_model():
    fig, ax = plt.subplots(figsize=(10, 4.5), dpi=300)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 5)
    ax.axis('off')

    # Background cards
    # Left: Traditional Chronological Inbox
    rect1 = patches.FancyBboxPatch((0.4, 0.4), 4.2, 4.2, boxstyle="round,pad=0.2",
                                   ec="#CBD5E1", fc="#F8FAFC", lw=1.5)
    ax.add_patch(rect1)
    ax.text(2.5, 4.2, "Traditional Chronological Inbox", ha="center", va="center",
            fontsize=12, fontweight="bold", color="#334155")
    ax.text(2.5, 3.8, "(Time-Ordered Queue • High Cognitive Load)", ha="center", va="center",
            fontsize=9, style="italic", color="#64748B")

    trad_emails = [
        ("09:42 AM - Newsletter: Tech Roundup", "#E2E8F0", "#475569"),
        ("09:38 AM - URGENT: Board Deck Approval", "#FEE2E2", "#991B1B"),
        ("09:30 AM - Marketing: 50% Cloud Discount", "#E2E8F0", "#475569"),
        ("09:15 AM - Lunch Catering Receipt", "#E2E8F0", "#475569"),
        ("08:50 AM - Contract Signature Required", "#FEF3C7", "#92400E"),
    ]
    for i, (txt, bg, fg) in enumerate(trad_emails):
        y = 3.2 - i * 0.6
        p = patches.FancyBboxPatch((0.8, y - 0.22), 3.4, 0.44, boxstyle="round,pad=0.08",
                                   ec="#CBD5E1", fc=bg, lw=1)
        ax.add_patch(p)
        ax.text(1.0, y, txt, ha="left", va="center", fontsize=8.5, color=fg, fontweight="medium")

    # Center arrow
    ax.annotate("", xy=(5.2, 2.5), xytext=(4.8, 2.5),
                arrowprops=dict(arrowstyle="->", lw=2.5, color="#2563EB"))
    ax.text(5.0, 2.8, "Priora AI\nTriage", ha="center", va="center",
            fontsize=8.5, fontweight="bold", color="#1D4ED8")

    # Right: Priora Executive Attention Workspace
    rect2 = patches.FancyBboxPatch((5.4, 0.4), 4.2, 4.2, boxstyle="round,pad=0.2",
                                   ec="#93C5FD", fc="#EFF6FF", lw=1.5)
    ax.add_patch(rect2)
    ax.text(7.5, 4.2, "Priora Attention Workspace", ha="center", va="center",
            fontsize=12, fontweight="bold", color="#1E3A8A")
    ax.text(7.5, 3.8, "(Decision-Centric • Explainable Urgency)", ha="center", va="center",
            fontsize=9, style="italic", color="#3B82F6")

    priora_sections = [
        ("PRIORITY 1: Executive Briefing (Key Decisions)", "#DBEAFE", "#1E40AF", "Top Priority"),
        ("ACTION REQ: Board Deck Approval (Score: 95)", "#FEE2E2", "#B91C1C", "Urgent / Critical"),
        ("WAITING ON: Contract Counterparty (2d elapsed)", "#FEF3C7", "#B45309", "Dependency"),
        ("CALENDAR: Free Meeting Slots Detected", "#D1FAE5", "#065F46", "Contextual Action"),
        ("DEFERRED: Background Informational Feed", "#F1F5F9", "#64748B", "Deferred"),
    ]
    for i, (txt, bg, fg, tag) in enumerate(priora_sections):
        y = 3.2 - i * 0.6
        p = patches.FancyBboxPatch((5.8, y - 0.22), 3.4, 0.44, boxstyle="round,pad=0.08",
                                   ec="#BFDBFE", fc=bg, lw=1)
        ax.add_patch(p)
        ax.text(6.0, y, txt, ha="left", va="center", fontsize=8.2, color=fg, fontweight="bold")

    plt.savefig(os.path.join(FIGURES_DIR, "fig_1_1_attention_model.png"), bbox_inches="tight")
    plt.close()

def fig_2_1_system_architecture():
    fig, ax = plt.subplots(figsize=(10, 6.5), dpi=300)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 6.5)
    ax.axis('off')

    # Layer 1: Client Application Layer
    p1 = patches.FancyBboxPatch((0.5, 4.8), 9.0, 1.4, boxstyle="round,pad=0.15",
                                ec="#2563EB", fc="#EFF6FF", lw=1.5)
    ax.add_patch(p1)
    ax.text(0.8, 5.9, "1. CLIENT WORKSPACE TIER (Next.js 16 App Router & React 19)",
            fontsize=10.5, fontweight="bold", color="#1E40AF")

    boxes_l1 = [
        (1.0, 5.0, 1.8, 0.6, "3-Pane Workspace\n(Feed / Reader / Actions)", "#DBEAFE"),
        (3.1, 5.0, 1.8, 0.6, "Executive Briefing\n(Decision Agenda)", "#DBEAFE"),
        (5.2, 5.0, 1.8, 0.6, "AI Draft Composer\n(Tone Modulation)", "#DBEAFE"),
        (7.3, 5.0, 1.8, 0.6, "Edge Client Cache\n(LocalStorage L1)", "#DBEAFE"),
    ]
    for x, y, w, h, t, bg in boxes_l1:
        ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.05",
                                           ec="#93C5FD", fc=bg, lw=1))
        ax.text(x + w/2, y + h/2, t, ha="center", va="center", fontsize=8, color="#1E3A8A", fontweight="medium")

    # Layer 2: Full-Stack Backend / API Router Layer
    p2 = patches.FancyBboxPatch((0.5, 2.7), 9.0, 1.8, boxstyle="round,pad=0.15",
                                ec="#0D9488", fc="#F0FDFA", lw=1.5)
    ax.add_patch(p2)
    ax.text(0.8, 4.2, "2. CORE APPLICATION & API SERVICE TIER (Next.js Serverless Route Handlers)",
            fontsize=10.5, fontweight="bold", color="#0F766E")

    boxes_l2 = [
        (0.8, 2.9, 1.9, 1.0, "Better Auth v1.6\n• Google OAuth 2.0\n• Multi-Scope Token Mgmt\n• Tenant Isolation", "#CCFBF1"),
        (2.9, 2.9, 2.0, 1.0, "Gmail Engine\n• 15-Day History Sync\n• Base64url Parser\n• Pub/Sub Webhooks\n• RFC-2822 Dispatcher", "#CCFBF1"),
        (5.1, 2.9, 2.0, 1.0, "AI Orchestrator\n• AIService (Server)\n• Structured JSON Schemas\n• Urgency/Priority Scorer\n• 3-Tier Cache Mutex", "#CCFBF1"),
        (7.3, 2.9, 1.9, 1.0, "Workflow Services\n• Scheduled Emails (CAS)\n• Automation Rules Engine\n• Calendar Free/Busy\n• SSE Server Events", "#CCFBF1"),
    ]
    for x, y, w, h, t, bg in boxes_l2:
        ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.05",
                                           ec="#5EEAD4", fc=bg, lw=1))
        ax.text(x + w/2, y + h/2, t, ha="center", va="center", fontsize=7.5, color="#115E59", fontweight="medium")

    # Layer 3: Persistence and External Integrations
    p3 = patches.FancyBboxPatch((0.5, 0.4), 9.0, 2.0, boxstyle="round,pad=0.15",
                                ec="#64748B", fc="#F8FAFC", lw=1.5)
    ax.add_patch(p3)
    ax.text(0.8, 2.1, "3. PERSISTENCE & EXTERNAL FOUNDATION LAYER",
            fontsize=10.5, fontweight="bold", color="#334155")

    boxes_l3 = [
        (0.8, 0.6, 2.7, 1.2, "Neon Serverless PostgreSQL\n(Prisma ORM v7 with @prisma/adapter-pg)\n• User, Account, Session\n• Thread & Email AI Caches\n• ScheduledEmail & AutomationRule", "#E2E8F0"),
        (3.8, 0.6, 2.7, 1.2, "External AI Inference Engines\n• Groq LPU (gpt-oss-20b)\n• Google Gemini 2.0 Flash Fallback\n• Sub-second JSON completions\n• Zero-retention enterprise inference", "#E2E8F0"),
        (6.8, 0.6, 2.4, 1.2, "Google Cloud Ecosystem\n• Gmail REST API v1\n• Cloud Pub/Sub Webhooks\n• Google Calendar FreeBusy\n• OAuth 2.0 Identity Platform", "#E2E8F0"),
    ]
    for x, y, w, h, t, bg in boxes_l3:
        ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.05",
                                           ec="#CBD5E1", fc=bg, lw=1))
        ax.text(x + w/2, y + h/2, t, ha="center", va="center", fontsize=7.5, color="#1E293B", fontweight="medium")

    # Connectors
    ax.annotate("", xy=(5.0, 4.8), xytext=(5.0, 4.5),
                arrowprops=dict(arrowstyle="<->", lw=1.8, color="#2563EB"))
    ax.annotate("", xy=(5.0, 2.7), xytext=(5.0, 2.4),
                arrowprops=dict(arrowstyle="<->", lw=1.8, color="#0D9488"))

    plt.savefig(os.path.join(FIGURES_DIR, "fig_2_1_system_architecture.png"), bbox_inches="tight")
    plt.close()

def fig_3_1_auth_flow():
    fig, ax = plt.subplots(figsize=(9.5, 4.8), dpi=300)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 5)
    ax.axis('off')

    steps = [
        (0.5, 3.2, 1.6, 1.2, "1. Executive\nInitiates Login\n(Web UI)", "#EFF6FF", "#1D4ED8"),
        (2.4, 3.2, 1.8, 1.2, "2. Better Auth\nRedirects to Google\nOAuth 2.0 Server", "#F0FDFA", "#0F766E"),
        (4.5, 3.2, 2.0, 1.2, "3. Google Consent\nScreen Grants Multi-\nScope Permissions\n(Gmail modify/send)", "#FEF3C7", "#B45309"),
        (6.8, 3.2, 1.8, 1.2, "4. OAuth Callback\nBetter Auth Stores\nTokens in Neon DB", "#EDE9FE", "#6D28D9"),
        (8.8, 3.2, 1.0, 1.2, "5. Active\nSession\nGranted", "#DCFCE7", "#15803D"),
    ]

    for x, y, w, h, text, bg, border in steps:
        p = patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.08",
                                   ec=border, fc=bg, lw=1.5)
        ax.add_patch(p)
        ax.text(x + w/2, y + h/2, text, ha="center", va="center", fontsize=8, color="#0F172A", fontweight="semibold")

    # Horizontal arrows
    ax.annotate("", xy=(2.4, 3.8), xytext=(2.1, 3.8), arrowprops=dict(arrowstyle="->", lw=1.5, color="#475569"))
    ax.annotate("", xy=(4.5, 3.8), xytext=(4.2, 3.8), arrowprops=dict(arrowstyle="->", lw=1.5, color="#475569"))
    ax.annotate("", xy=(6.8, 3.8), xytext=(6.5, 3.8), arrowprops=dict(arrowstyle="->", lw=1.5, color="#475569"))
    ax.annotate("", xy=(8.8, 3.8), xytext=(8.6, 3.8), arrowprops=dict(arrowstyle="->", lw=1.5, color="#475569"))

    # Token Refresh Bottom Flow
    p_rf = patches.FancyBboxPatch((2.0, 0.6), 6.0, 1.8, boxstyle="round,pad=0.1",
                                  ec="#E11D48", fc="#FFF1F2", lw=1.5)
    ax.add_patch(p_rf)
    ax.text(5.0, 2.0, "Automated Token Refresh Protocol (getValidAccessToken)",
            ha="center", va="center", fontsize=9.5, fontweight="bold", color="#9F1239")
    ax.text(5.0, 1.35, "1. Checks expiresAt < Date.now() + 60,000ms.\n2. Dispatches POST to oauth2.googleapis.com/token with refreshToken.\n3. Atomically updates Prisma Account with new accessToken without logging user out.",
            ha="center", va="center", fontsize=8, color="#475569")

    # Arrow down to refresh
    ax.annotate("Token Expired (<60s)", xy=(5.0, 2.4), xytext=(5.0, 3.2),
                arrowprops=dict(arrowstyle="->", lw=1.5, color="#E11D48"),
                fontsize=7.5, color="#E11D48", ha="center")

    plt.savefig(os.path.join(FIGURES_DIR, "fig_3_1_auth_flow.png"), bbox_inches="tight")
    plt.close()

def fig_3_2_gmail_sync():
    fig, ax = plt.subplots(figsize=(10, 4.8), dpi=300)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 5)
    ax.axis('off')

    stages = [
        (0.5, 2.6, 1.8, 1.8, "Stage 1: Discovery\n• Query rolling 15d\n  after:timestamp\n• HistoryId tracking\n• Max 500 threads", "#EFF6FF", "#2563EB"),
        (2.6, 2.6, 2.0, 1.8, "Stage 2: Delta Filter\n• Compare local DB\n  snippets & IDs\n• Filter out cached\n  unmodified threads", "#F0FDFA", "#0D9488"),
        (4.9, 2.6, 2.2, 1.8, "Stage 3: Parallel Fetch\n• Concurrent batch of 8\n• Full RFC MIME parse\n• Strip HTML & binaries\n• Plaintext only saved", "#FEF3C7", "#D97706"),
        (7.4, 2.6, 2.1, 1.8, "Stage 4: Upsert & Event\n• Atomic Prisma upsert\n• LabelOnThread join\n• Trigger AI analysis\n• SSE push broadcast", "#DCFCE7", "#16A34A"),
    ]
    for x, y, w, h, t, bg, bdr in stages:
        ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.08", ec=bdr, fc=bg, lw=1.5))
        ax.text(x + w/2, y + h/2, t, ha="center", va="center", fontsize=8, color="#0F172A", fontweight="medium")

    # Connectors
    ax.annotate("", xy=(2.6, 3.5), xytext=(2.3, 3.5), arrowprops=dict(arrowstyle="->", lw=1.8, color="#2563EB"))
    ax.annotate("", xy=(4.9, 3.5), xytext=(4.6, 3.5), arrowprops=dict(arrowstyle="->", lw=1.8, color="#0D9488"))
    ax.annotate("", xy=(7.4, 3.5), xytext=(7.1, 3.5), arrowprops=dict(arrowstyle="->", lw=1.8, color="#D97706"))

    # Bottom Webhook and Retention callouts
    p_wh = patches.FancyBboxPatch((0.5, 0.4), 4.3, 1.6, boxstyle="round,pad=0.1", ec="#9333EA", fc="#FAF5FF", lw=1.2)
    ax.add_patch(p_wh)
    ax.text(2.65, 1.6, "Cloud Pub/Sub Push Webhook (/api/webhooks/gmail)", ha="center", va="center", fontsize=8.5, fontweight="bold", color="#6B21A8")
    ax.text(2.65, 1.0, "Decodes Base64 message.data → Extracts historyId →\nInvokes syncGmailHistoryDelta() in 200–500ms →\nDispatches real-time SSE event to active tabs.", ha="center", va="center", fontsize=7.5, color="#475569")

    p_rt = patches.FancyBboxPatch((5.2, 0.4), 4.3, 1.6, boxstyle="round,pad=0.1", ec="#475569", fc="#F8FAFC", lw=1.2)
    ax.add_patch(p_rt)
    ax.text(7.35, 1.6, "Rolling 15-Day Retention (cleanupExpiredLocalData)", ha="center", va="center", fontsize=8.5, fontweight="bold", color="#1E293B")
    ax.text(7.35, 1.0, "Deletes cached emails older than cutoff (internalDate < now - 15d).\nPrunes empty threads. Preserves Gmail source of truth.\nZero long-term stale email footprint on database.", ha="center", va="center", fontsize=7.5, color="#475569")

    plt.savefig(os.path.join(FIGURES_DIR, "fig_3_2_gmail_sync.png"), bbox_inches="tight")
    plt.close()

def fig_3_3_er_diagram():
    fig, ax = plt.subplots(figsize=(10, 6.2), dpi=300)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 6.2)
    ax.axis('off')

    entities = [
        # (x, y, w, h, title, fields, color)
        (0.4, 4.0, 2.0, 1.9, "User (Auth & Profile)",
         ["id (String, PK)", "email (String, Unique)", "name (String)", "emailVerified (Boolean)", "createdAt (DateTime)"], "#3B82F6"),
        (2.8, 4.0, 2.0, 1.9, "Account (OAuth)",
         ["id (String, PK)", "userId (FK -> User)", "accessToken (Text)", "refreshToken (Text)", "scope (Text)"], "#0D9488"),
        (5.2, 4.0, 2.2, 1.9, "GmailAccount",
         ["id (String, PK)", "userId (FK -> User)", "email (String)", "historyId (String)", "lastSyncedAt (DateTime)"], "#8B5CF6"),
        (7.8, 4.0, 1.8, 1.9, "SyncState",
         ["id (String, PK)", "accountId (FK -> Gmail)", "lastHistoryId (String)", "status (String)", "totalSynced (Int)"], "#10B981"),
        (0.4, 1.0, 2.5, 2.4, "Thread (AI Cache)",
         ["id (String, PK)", "accountId (FK)", "gmailThreadId (String)", "subject, snippet (String)", "priority, category (String)", "aiSummary (Text)", "executiveBrief (Text)", "urgencyScore, importanceScore (Int)", "analyzedAt (DateTime)"], "#F59E0B"),
        (3.3, 1.0, 2.2, 2.4, "Email (Plaintext Only)",
         ["id (String, PK)", "threadId (FK -> Thread)", "accountId (FK -> Gmail)", "gmailId (String)", "fromEmail, toEmail (String)", "bodyText (Text, Plaintext)", "internalDate (DateTime)", "attachmentMeta (Json)"], "#EF4444"),
        (5.9, 1.4, 1.8, 2.0, "ScheduledEmail",
         ["id (String, PK)", "userId, accountId (FK)", "toEmails, subject (Json/Str)", "bodyTextEncrypted (Text)", "scheduledAt (DateTime UTC)", "status (SCHEDULED/SENT)", "idempotencyKey (String)"], "#6366F1"),
        (8.0, 1.4, 1.7, 2.0, "AutomationRule / Log",
         ["id (String, PK)", "userId (FK -> User)", "conditions, actions (Json)", "priorityOrder (Int)", "isActive (Boolean)", "AutomationLog (Audit)"], "#EC4899"),
    ]

    for x, y, w, h, title, fields, border_col in entities:
        ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.06",
                                           ec=border_col, fc="#FFFFFF", lw=1.5))
        ax.add_patch(patches.Rectangle((x, y + h - 0.35), w, 0.35, fc=border_col))
        ax.text(x + w/2, y + h - 0.18, title, ha="center", va="center", fontsize=7.8, color="#FFFFFF", fontweight="bold")

        field_y = y + h - 0.55
        for f in fields:
            ax.text(x + 0.1, field_y, f, fontsize=6.5, color="#334155")
            field_y -= 0.19

    # Relations
    lines = [
        ((2.4, 5.0), (2.8, 5.0), "1:N"),
        ((1.4, 4.0), (1.4, 3.4), "1:N"),
        ((4.8, 5.0), (5.2, 5.0), "1:1"),
        ((7.4, 5.0), (7.8, 5.0), "1:1"),
        ((2.9, 2.2), (3.3, 2.2), "1:N"),
    ]
    for (x1, y1), (x2, y2), label in lines:
        ax.plot([x1, x2], [y1, y2], color="#64748B", lw=1.2, ls="--")
        ax.text((x1+x2)/2, (y1+y2)/2 + 0.08, label, fontsize=6.5, color="#64748B", ha="center")

    plt.savefig(os.path.join(FIGURES_DIR, "fig_3_3_er_diagram.png"), bbox_inches="tight")
    plt.close()

def fig_3_4_ai_pipeline():
    fig, ax = plt.subplots(figsize=(10, 4.8), dpi=300)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 5)
    ax.axis('off')

    steps = [
        (0.4, 1.8, 1.6, 2.4, "1. Context Extraction\n\n• Top 3 recent emails\n• Trim body to 500 chars\n• Strip tracking pixels\n• Token budget <300\n• Fast payload prep", "#EFF6FF", "#2563EB"),
        (2.3, 1.8, 1.7, 2.4, "2. Prompt & Schema\n\n• System persona:\n  Executive Assistant\n• Strict JSON Schema:\n  - executiveBrief\n  - urgency/importance\n  - commitments & tasks\n  - confidenceScore", "#F0FDFA", "#0D9488"),
        (4.3, 1.8, 1.8, 2.4, "3. Groq LPU Inference\n\n• openai/gpt-oss-20b\n• temperature=0.1\n• Sub-400ms latency\n• Automatic failover to\n  compound-mini / Gemini\n• Zero data retention", "#FEF3C7", "#D97706"),
        (6.4, 1.8, 1.6, 2.4, "4. Normalization\n\n• parseGroqJSON()\n• Value bounds [0..100]\n• Default fallbacks\n• Zod runtime validation\n• Sentiment tagging", "#EDE9FE", "#7C3AED"),
        (8.3, 1.8, 1.4, 2.4, "5. Persistence\n\n• Prisma UPDATE\n• analyzedAt=NOW\n• aiVersion=1\n• LocalStorage L1\n• SSE broadcast", "#DCFCE7", "#16A34A"),
    ]

    for x, y, w, h, t, bg, bdr in steps:
        ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.08", ec=bdr, fc=bg, lw=1.5))
        ax.text(x + w/2, y + h/2, t, ha="center", va="center", fontsize=7.8, color="#0F172A", fontweight="medium")

    # Arrows
    for i in range(len(steps)-1):
        x_start = steps[i][0] + steps[i][2]
        x_end = steps[i+1][0]
        ax.annotate("", xy=(x_end, 3.0), xytext=(x_start, 3.0),
                    arrowprops=dict(arrowstyle="->", lw=1.8, color="#475569"))

    # Bottom Banner: Concurrency Mutex
    p_mutex = patches.FancyBboxPatch((1.5, 0.4), 7.0, 1.0, boxstyle="round,pad=0.08",
                                     ec="#BE123C", fc="#FFF1F2", lw=1.2)
    ax.add_patch(p_mutex)
    ax.text(5.0, 0.9, "Concurrency Invariant: activeAnalysisMap Mutex", ha="center", va="center",
            fontsize=8.5, fontweight="bold", color="#9F1239")
    ax.text(5.0, 0.6, "In-memory Map<threadId, Promise> joins duplicate concurrent requests into a single in-flight LLM call.",
            ha="center", va="center", fontsize=7.5, color="#475569")

    plt.savefig(os.path.join(FIGURES_DIR, "fig_3_4_ai_pipeline.png"), bbox_inches="tight")
    plt.close()

def fig_3_5_scoring_matrix():
    fig, ax = plt.subplots(figsize=(8.5, 5.5), dpi=300)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 10)

    # Styling axes
    ax.set_xlabel("Urgency Score (Time Proximity & Deadlines: 0–100)", fontsize=10, fontweight="bold", color="#1E293B")
    ax.set_ylabel("Importance Score (Stakeholder & Impact: 0–100)", fontsize=10, fontweight="bold", color="#1E293B")
    ax.set_title("Priora Dual-Axis Priority & Urgency Scoring Matrix", fontsize=12, fontweight="bold", color="#0F172A", pad=12)

    # Quadrant backgrounds
    # Q1: High Urgency, High Importance -> Immediate Executive Action
    ax.add_patch(patches.Rectangle((5, 5), 5, 5, fc="#FEE2E2", ec="none", alpha=0.6))
    ax.text(7.5, 8.5, "QUADRANT I: CRITICAL ACTION\n(Score: 75–100)\n• Board approvals & legal threats\n• Same-day deadlines\n• Surfaces in 5-sec Briefing banner",
            ha="center", va="center", fontsize=8.5, fontweight="bold", color="#991B1B")

    # Q2: Low Urgency, High Importance -> Strategic VIP / Scheduled Focus
    ax.add_patch(patches.Rectangle((0, 5), 5, 5, fc="#FEF3C7", ec="none", alpha=0.6))
    ax.text(2.5, 8.5, "QUADRANT II: STRATEGIC / VIP\n(Importance >= 60, Urgency < 50)\n• Key investor updates\n• Partnership agreements\n• Pinned to VIP Inbox Feed",
            ha="center", va="center", fontsize=8.5, fontweight="bold", color="#92400E")

    # Q3: High Urgency, Low Importance -> Delegate / Automated Triage
    ax.add_patch(patches.Rectangle((5, 0), 5, 5, fc="#EFF6FF", ec="none", alpha=0.6))
    ax.text(7.5, 2.5, "QUADRANT III: OPERATIONAL TRIAGE\n(Urgency >= 60, Importance < 50)\n• Expiring trial notices\n• Meeting logistics / rescheduling\n• Auto-draft reply ready",
            ha="center", va="center", fontsize=8.5, fontweight="bold", color="#1E40AF")

    # Q4: Low Urgency, Low Importance -> Low Priority / Newsletters
    ax.add_patch(patches.Rectangle((0, 0), 5, 5, fc="#F1F5F9", ec="none", alpha=0.6))
    ax.text(2.5, 2.5, "QUADRANT IV: FYI & DEFERRED\n(Score < 40)\n• Newsletters & promotional\n• Vendor cold reach-outs\n• Filtered from Executive Brief",
            ha="center", va="center", fontsize=8.5, fontweight="bold", color="#475569")

    # Grid lines and axes
    ax.axvline(5, color="#94A3B8", lw=1.5, ls="--")
    ax.axhline(5, color="#94A3B8", lw=1.5, ls="--")
    ax.set_xticks([0, 25, 50, 75, 100])
    ax.set_yticks([0, 25, 50, 75, 100])
    ax.grid(True, ls=":", color="#CBD5E1", alpha=0.5)

    plt.savefig(os.path.join(FIGURES_DIR, "fig_3_5_scoring_matrix.png"), bbox_inches="tight")
    plt.close()

def fig_3_6_cache_lifecycle():
    fig, ax = plt.subplots(figsize=(9.5, 5.0), dpi=300)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 5)
    ax.axis('off')

    # Three Tiers
    tiers = [
        (0.6, 2.8, 2.6, 1.8, "Layer 1: Edge Client\n(Browser localStorage)\n\n• Key: priora_cached_summary_{id}\n• TTL: 7-day rolling window\n• Hit Latency: <10ms\n• Instant UI hydration", "#EFF6FF", "#2563EB"),
        (3.7, 2.8, 2.6, 1.8, "Layer 2: PostgreSQL DB\n(Prisma Thread Model)\n\n• Valid invariant:\n  analyzedAt >= lastMessageAt\n• Hit Latency: ~40–80ms\n• Hydrates edge cache on hit", "#F0FDFA", "#0D9488"),
        (6.8, 2.8, 2.6, 1.8, "Layer 3: Concurrency Mutex\n(In-Memory activeAnalysisMap)\n\n• Prevents duplicate LLM calls\n• Reuses in-flight Promise\n• Sub-500ms Groq execution\n• Auto-cleans on settle", "#FEF3C7", "#D97706"),
    ]
    for x, y, w, h, t, bg, bdr in tiers:
        ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.08", ec=bdr, fc=bg, lw=1.5))
        ax.text(x + w/2, y + h/2, t, ha="center", va="center", fontsize=8, color="#0F172A", fontweight="medium")

    # Connectors
    ax.annotate("Cache Miss", xy=(3.7, 3.7), xytext=(3.2, 3.7),
                arrowprops=dict(arrowstyle="->", lw=1.5, color="#2563EB"), fontsize=7.5, color="#2563EB")
    ax.annotate("Stale / None", xy=(6.8, 3.7), xytext=(6.3, 3.7),
                arrowprops=dict(arrowstyle="->", lw=1.5, color="#0D9488"), fontsize=7.5, color="#0D9488")

    # Bottom: Delta Re-Analysis Protocol (RFC-004)
    p_delta = patches.FancyBboxPatch((0.6, 0.4), 8.8, 1.8, boxstyle="round,pad=0.1",
                                     ec="#7C3AED", fc="#FAF5FF", lw=1.5)
    ax.add_patch(p_delta)
    ax.text(5.0, 1.8, "RFC-004 Delta Re-Analysis Protocol (60%+ Token Reduction)",
            ha="center", va="center", fontsize=9.5, fontweight="bold", color="#6D28D9")
    ax.text(5.0, 1.1, "When thread receives reply N: Instead of re-reading entire thread history, the engine constructs a Delta Prompt:\n[Prior Executive Brief] + [Prior Commitments] + [Incoming Message #N Only] → Yields updated brief & delta tasks.\nBenchmark Savings: 5 msgs = 75% reduction • 10 msgs = 85% reduction • 20 msgs = 92% reduction.",
            ha="center", va="center", fontsize=8, color="#334155")

    plt.savefig(os.path.join(FIGURES_DIR, "fig_3_6_cache_lifecycle.png"), bbox_inches="tight")
    plt.close()

def fig_3_7_scheduled_lifecycle():
    fig, ax = plt.subplots(figsize=(10, 4.8), dpi=300)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 5)
    ax.axis('off')

    states = [
        (0.5, 3.0, 1.4, 1.2, "DRAFT\n(User composing)", "#F1F5F9", "#64748B"),
        (2.3, 3.0, 1.6, 1.2, "SCHEDULED\n(Locked in queue\nscheduledAt > now)", "#EFF6FF", "#2563EB"),
        (4.5, 3.0, 1.6, 1.2, "SENDING\n(CAS lock lease\nworker holds lock)", "#FEF3C7", "#D97706"),
        (6.8, 3.0, 1.4, 1.2, "SENT\n(Dispatched OK\nRFC-2822 ID)", "#DCFCE7", "#16A34A"),
        (8.6, 3.0, 1.1, 1.2, "FAILED\n(Max retries)", "#FEE2E2", "#DC2626"),
        (2.3, 0.8, 1.6, 1.2, "CANCELLED\n(User cancelled\nprior to dispatch)", "#FEE2E2", "#B91C1C"),
    ]

    for x, y, w, h, t, bg, bdr in states:
        ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.08", ec=bdr, fc=bg, lw=1.5))
        ax.text(x + w/2, y + h/2, t, ha="center", va="center", fontsize=8, color="#0F172A", fontweight="bold")

    # Transitions
    ax.annotate("Confirm Send", xy=(2.3, 3.6), xytext=(1.9, 3.6), arrowprops=dict(arrowstyle="->", lw=1.5, color="#2563EB"))
    ax.annotate("Due (CAS)", xy=(4.5, 3.6), xytext=(3.9, 3.6), arrowprops=dict(arrowstyle="->", lw=1.5, color="#D97706"))
    ax.annotate("Gmail 200 OK", xy=(6.8, 3.6), xytext=(6.1, 3.6), arrowprops=dict(arrowstyle="->", lw=1.5, color="#16A34A"))
    ax.annotate("Terminal Err", xy=(8.6, 3.6), xytext=(8.2, 3.6), arrowprops=dict(arrowstyle="->", lw=1.5, color="#DC2626"))
    ax.annotate("Cancel Click", xy=(3.1, 2.0), xytext=(3.1, 3.0), arrowprops=dict(arrowstyle="->", lw=1.5, color="#B91C1C"))
    ax.annotate("Retry (exp backoff)", xy=(4.8, 4.3), xytext=(4.8, 4.3),
                arrowprops=dict(arrowstyle="->", lw=1.2, color="#D97706", connectionstyle="arc3,rad=-0.4"))

    # Bottom Guarantee
    p_info = patches.FancyBboxPatch((4.5, 0.6), 5.2, 1.6, boxstyle="round,pad=0.1", ec="#0D9488", fc="#F0FDFA", lw=1.2)
    ax.add_patch(p_info)
    ax.text(7.1, 1.7, "Distributed Exactly-Once Invariant (RFC-001)", ha="center", va="center", fontsize=8.5, fontweight="bold", color="#0F766E")
    ax.text(7.1, 1.1, "• Atomic CAS row lock: status='SENDING', lockWorkerId, lockAcquiredAt\n• Client Deduplication: X-Priora-Schedule-ID + unique Message-ID\n• 5-minute lease timeout allows automated crash recovery without duplicate sends.", ha="center", va="center", fontsize=7.5, color="#334155")

    plt.savefig(os.path.join(FIGURES_DIR, "fig_3_7_scheduled_lifecycle.png"), bbox_inches="tight")
    plt.close()

def fig_3_8_automation_engine():
    fig, ax = plt.subplots(figsize=(10, 5.0), dpi=300)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 5)
    ax.axis('off')

    # Guardrails Pipeline
    steps = [
        (0.4, 2.4, 1.6, 2.0, "1. Incoming\nSynced Thread\n\n• Subject & sender\n• Sentiment analysis\n• Urgency score", "#EFF6FF", "#2563EB"),
        (2.3, 2.4, 1.6, 2.0, "2. Loop Check\nGuardrail\n\n• no-reply / bot?\n• mailer-daemon?\n• Abort if bounce!", "#FEE2E2", "#DC2626"),
        (4.2, 2.4, 1.6, 2.0, "3. Sentiment\nBailout\n\n• Frustrated / legal?\n• Urgency >= 8?\n• Downgrade to draft", "#FEF3C7", "#D97706"),
        (6.1, 2.4, 1.6, 2.0, "4. Rate Limiter\n& Allowlist\n\n• Max 5 auto/hour\n• Allowlist domains\n• VIP override check", "#F0FDFA", "#0D9488"),
        (8.0, 2.4, 1.6, 2.0, "5. Safe Dispatch\n\n• 60s grace period\n• Scheduled queue\n• Audit log stored", "#DCFCE7", "#16A34A"),
    ]

    for x, y, w, h, t, bg, bdr in steps:
        ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.08", ec=bdr, fc=bg, lw=1.5))
        ax.text(x + w/2, y + h/2, t, ha="center", va="center", fontsize=7.8, color="#0F172A", fontweight="semibold")

    for i in range(len(steps)-1):
        ax.annotate("", xy=(steps[i+1][0], 3.4), xytext=(steps[i][0] + steps[i][2], 3.4),
                    arrowprops=dict(arrowstyle="->", lw=1.8, color="#475569"))

    # Global Kill Switch Banner
    p_kill = patches.FancyBboxPatch((1.0, 0.4), 8.0, 1.4, boxstyle="round,pad=0.1", ec="#991B1B", fc="#FFF1F2", lw=1.5)
    ax.add_patch(p_kill)
    ax.text(5.0, 1.4, "GLOBAL EMERGENCY KILL SWITCH (/api/automation/kill-switch)", ha="center", va="center",
            fontsize=9.5, fontweight="bold", color="#991B1B")
    ax.text(5.0, 0.85, "A single executive toggle immediately halts all active automation evaluation in <5ms.\nAll pending actions logged as BLOCKED_GUARDRAIL in AutomationLog for forensic transparency.",
            ha="center", va="center", fontsize=8, color="#475569")

    plt.savefig(os.path.join(FIGURES_DIR, "fig_3_8_automation_engine.png"), bbox_inches="tight")
    plt.close()

def fig_3_9_workspace_layout():
    fig, ax = plt.subplots(figsize=(10, 5.5), dpi=300)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 5.5)
    ax.axis('off')

    # Top Header
    ax.add_patch(patches.Rectangle((0.4, 4.8), 9.2, 0.5, fc="#1E293B", ec="none"))
    ax.text(0.6, 5.05, "PRIORA | Executive Inbox Workspace", fontsize=9, fontweight="bold", color="#FFFFFF", va="center")
    ax.text(7.5, 5.05, "Search (Cmd+K) • Sync Active • user@corp.com", fontsize=7.5, color="#94A3B8", va="center")

    # Pane 1: Navigation & Folders
    ax.add_patch(patches.Rectangle((0.4, 0.4), 1.8, 4.3, fc="#F8FAFC", ec="#CBD5E1", lw=1.2))
    ax.text(1.3, 4.4, "PANE 1: NAVIGATION", fontsize=8, fontweight="bold", color="#334155", ha="center")
    nav_items = ["[Inbox] Priority Inbox (12)", "[Brief] Daily Briefing", "[Wait] Waiting On (4)", "[Stats] Insights & Velocity", "[Rules] Rules Engine", "[Outbox] Scheduled (2)"]
    for i, itm in enumerate(nav_items):
        ax.text(0.55, 3.9 - i*0.5, itm, fontsize=7.2, color="#475569" if i>0 else "#1D4ED8", fontweight="bold" if i==0 else "normal")

    # Pane 2: Thread Feed List
    ax.add_patch(patches.Rectangle((2.3, 0.4), 3.2, 4.3, fc="#FFFFFF", ec="#CBD5E1", lw=1.2))
    ax.text(3.9, 4.4, "PANE 2: THREAD FEED", fontsize=8, fontweight="bold", color="#334155", ha="center")
    feeds = [
        ("URGENT • Score 95\nQ3 Board Deck Review\nCFO Robert • 10m ago", "#FEE2E2", "#991B1B"),
        ("ACTION • Score 82\nVendor Contract Renewal\nLegal Counsel • 45m ago", "#FEF3C7", "#92400E"),
        ("VIP • Score 74\nSeries-B Investor Update\nPartner Sarah • 2h ago", "#EDE9FE", "#6D28D9"),
        ("FYI • Score 32\nEngineering Weekly Sync\nTeam Lead Alex • 4h ago", "#F1F5F9", "#475569"),
    ]
    for i, (txt, bg, fg) in enumerate(feeds):
        y = 3.8 - i * 0.85
        ax.add_patch(patches.FancyBboxPatch((2.45, y - 0.35), 2.9, 0.7, boxstyle="round,pad=0.04", ec="#CBD5E1", fc=bg, lw=0.8))
        ax.text(2.55, y, txt, fontsize=7, color=fg, va="center")

    # Pane 3: Thread Reader & AI Actions
    ax.add_patch(patches.Rectangle((5.6, 0.4), 4.0, 4.3, fc="#F8FAFC", ec="#CBD5E1", lw=1.2))
    ax.text(7.6, 4.4, "PANE 3: READER & AI BRIEF", fontsize=8, fontweight="bold", color="#334155", ha="center")

    # Sub-panels in Pane 3
    # AI Summary Banner
    ax.add_patch(patches.FancyBboxPatch((5.8, 3.1), 3.6, 1.05, boxstyle="round,pad=0.05", ec="#93C5FD", fc="#EFF6FF", lw=1))
    ax.text(6.0, 3.9, "AI Brief (Score: 95/100 • Explainable AI)", fontsize=7.5, fontweight="bold", color="#1E40AF")
    ax.text(6.0, 3.5, "Board deck requires immediate CFO confirmation by 4 PM.\nExtracted Task: Sign resolution before board meeting.", fontsize=7, color="#1E3A8A")

    # Email Conversation Snippet
    ax.add_patch(patches.FancyBboxPatch((5.8, 1.7), 3.6, 1.25, boxstyle="round,pad=0.05", ec="#E2E8F0", fc="#FFFFFF", lw=1))
    ax.text(6.0, 2.75, "From: Robert Vance <robert@corp.com>", fontsize=7, fontweight="bold", color="#334155")
    ax.text(6.0, 2.3, "Attached is the revised financial deck for Q3. Please\nreview and sign the approval resolution by 4 PM today.", fontsize=7, color="#475569")

    # Context-Aware AI Draft Composer
    ax.add_patch(patches.FancyBboxPatch((5.8, 0.55), 3.6, 1.0, boxstyle="round,pad=0.05", ec="#A7F3D0", fc="#ECFDF5", lw=1))
    ax.text(6.0, 1.35, "AI Draft Composer [Concise | Formal | Call]", fontsize=7.5, fontweight="bold", color="#065F46")
    ax.text(6.0, 0.95, '"Reviewed deck. Financial adjustments approved; proceeding."\n[Send Reply]  [Schedule Send v]', fontsize=7, color="#047857")

    plt.savefig(os.path.join(FIGURES_DIR, "fig_3_9_workspace_layout.png"), bbox_inches="tight")
    plt.close()

def fig_4_1_briefing_agenda():
    fig, ax = plt.subplots(figsize=(10, 4.8), dpi=300)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 5)
    ax.axis('off')

    # Main Card
    p_main = patches.FancyBboxPatch((0.5, 0.4), 9.0, 4.2, boxstyle="round,pad=0.15",
                                    ec="#3B82F6", fc="#EFF6FF", lw=1.5)
    ax.add_patch(p_main)
    ax.text(5.0, 4.2, "PRIORA EXECUTIVE BRIEFING & DECISION AGENDA",
            ha="center", va="center", fontsize=11, fontweight="bold", color="#1E40AF")
    ax.text(5.0, 3.8, "Computed dynamically from 15-day rolling working set via AIService.getExecutiveBriefing()",
            ha="center", va="center", fontsize=8, color="#3B82F6", style="italic")

    # Digest Summary Box
    p_sum = patches.FancyBboxPatch((0.8, 2.7), 8.4, 0.85, boxstyle="round,pad=0.08",
                                   ec="#93C5FD", fc="#FFFFFF", lw=1)
    ax.add_patch(p_sum)
    ax.text(1.0, 3.25, "Daily Executive Digest:", fontsize=8.5, fontweight="bold", color="#1E3A8A")
    ax.text(1.0, 2.95, "3 high-priority threads require attention across 24 active conversations. Zero critical blockers.",
            fontsize=8, color="#334155")

    # Metrics Row
    m_boxes = [
        (0.8, 1.7, 2.6, 0.8, "Urgent Deadlines Today", "3 Items (Score >= 75)", "#FEE2E2", "#991B1B"),
        (3.7, 1.7, 2.6, 0.8, "Awaiting External Reply", "4 Bottlenecks Tracked", "#FEF3C7", "#92400E"),
        (6.6, 1.7, 2.6, 0.8, "Estimated Time Saved", "42 mins saved today", "#D1FAE5", "#065F46"),
    ]
    for x, y, w, h, title, val, bg, fg in m_boxes:
        ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.06", ec="#CBD5E1", fc=bg, lw=1))
        ax.text(x + w/2, y + 0.55, title, ha="center", va="center", fontsize=7.5, color="#64748B", fontweight="medium")
        ax.text(x + w/2, y + 0.25, val, ha="center", va="center", fontsize=8.5, color=fg, fontweight="bold")

    # Action Items checklist
    p_acts = patches.FancyBboxPatch((0.8, 0.6), 8.4, 0.95, boxstyle="round,pad=0.06",
                                    ec="#CBD5E1", fc="#FFFFFF", lw=1)
    ax.add_patch(p_acts)
    ax.text(1.0, 1.3, "Priority Action Checklist:", fontsize=8, fontweight="bold", color="#1E293B")
    ax.text(1.0, 1.0, "[!] Task 1: Review & sign CFO board financial deck (Due today 4:00 PM)", fontsize=7.5, color="#B91C1C", fontweight="medium")
    ax.text(1.0, 0.75, "[!] Task 2: Approve revised vendor services agreement clause 4.2 (Due Friday)", fontsize=7.5, color="#B45309", fontweight="medium")

    plt.savefig(os.path.join(FIGURES_DIR, "fig_4_1_briefing_agenda.png"), bbox_inches="tight")
    plt.close()

def fig_4_2_productivity_radar():
    fig, ax = plt.subplots(figsize=(10, 4.8), dpi=300)
    ax.set_xlim(0, 10)
    ax.set_ylim(0, 5)
    ax.axis('off')

    p_main = patches.FancyBboxPatch((0.5, 0.4), 9.0, 4.2, boxstyle="round,pad=0.15",
                                    ec="#0D9488", fc="#F0FDFA", lw=1.5)
    ax.add_patch(p_main)
    ax.text(5.0, 4.2, "EXECUTIVE COMMUNICATION VELOCITY & PRODUCTIVITY INSIGHTS",
            ha="center", va="center", fontsize=11, fontweight="bold", color="#0F766E")
    ax.text(5.0, 3.8, "Privacy-Guaranteed: Computed strictly from private mailbox timestamps without keylogging or surveillance",
            ha="center", va="center", fontsize=7.5, color="#14B8A6", style="italic")

    kpis = [
        (0.8, 2.2, 2.0, 1.3, "Weekly Time Saved", "4.8 hrs", "Based on ~2.5m/brief read\n+ 4m/draft generation", "#CCFBF1", "#115E59"),
        (3.0, 2.2, 2.0, 1.3, "Avg VIP Response", "18 mins", "Prioritized routing for\ninvestors & key partners", "#FEF3C7", "#92400E"),
        (5.2, 2.2, 2.0, 1.3, "Routine Response", "84 mins", "Batch triaged during\ndesignated focus blocks", "#EFF6FF", "#1D4ED8"),
        (7.4, 2.2, 2.0, 1.3, "Executive Focus Score", "92 / 100", "Ratio of high-leverage vs\ninterrupted communication", "#DCFCE7", "#15803D"),
    ]
    for x, y, w, h, t, v, d, bg, fg in kpis:
        ax.add_patch(patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.06", ec="#99F6E4", fc=bg, lw=1))
        ax.text(x + w/2, y + 1.05, t, ha="center", va="center", fontsize=7.5, color="#475569", fontweight="medium")
        ax.text(x + w/2, y + 0.7, v, ha="center", va="center", fontsize=10, color=fg, fontweight="bold")
        ax.text(x + w/2, y + 0.3, d, ha="center", va="center", fontsize=6.5, color="#64748B")

    # Bottom Weekly Volume Bar chart
    p_chart = patches.FancyBboxPatch((0.8, 0.6), 8.6, 1.4, boxstyle="round,pad=0.06", ec="#CBD5E1", fc="#FFFFFF", lw=1)
    ax.add_patch(p_chart)
    ax.text(1.0, 1.75, "Weekly Inbound Volume vs Prioritized Action Items:", fontsize=8, fontweight="bold", color="#1E293B")

    days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    inbound = [42, 58, 64, 51, 48, 14, 8]
    actionable = [8, 12, 14, 9, 7, 2, 1]

    for i, (d, in_cnt, act_cnt) in enumerate(zip(days, inbound, actionable)):
        bx = 2.0 + i * 0.95
        ax.text(bx + 0.2, 0.75, d, ha="center", fontsize=7, color="#64748B")
        # Inbound bar
        ax.add_patch(patches.Rectangle((bx, 0.95), 0.18, (in_cnt/70)*0.65, fc="#94A3B8"))
        # Actionable bar
        ax.add_patch(patches.Rectangle((bx + 0.22, 0.95), 0.18, (act_cnt/70)*0.65, fc="#2563EB"))

    ax.text(8.2, 1.25, "Grey: Total Inbound\nBlue: Surfaced Actions", fontsize=6.8, color="#334155")

    plt.savefig(os.path.join(FIGURES_DIR, "fig_4_2_productivity_radar.png"), bbox_inches="tight")
    plt.close()

if __name__ == "__main__":
    print("Generating Figure 1.1...")
    fig_1_1_attention_model()
    print("Generating Figure 2.1...")
    fig_2_1_system_architecture()
    print("Generating Figure 3.1...")
    fig_3_1_auth_flow()
    print("Generating Figure 3.2...")
    fig_3_2_gmail_sync()
    print("Generating Figure 3.3...")
    fig_3_3_er_diagram()
    print("Generating Figure 3.4...")
    fig_3_4_ai_pipeline()
    print("Generating Figure 3.5...")
    fig_3_5_scoring_matrix()
    print("Generating Figure 3.6...")
    fig_3_6_cache_lifecycle()
    print("Generating Figure 3.7...")
    fig_3_7_scheduled_lifecycle()
    print("Generating Figure 3.8...")
    fig_3_8_automation_engine()
    print("Generating Figure 3.9...")
    fig_3_9_workspace_layout()
    print("Generating Figure 4.1...")
    fig_4_1_briefing_agenda()
    print("Generating Figure 4.2...")
    fig_4_2_productivity_radar()
    print("All architectural figures generated successfully in report/figures/.")
