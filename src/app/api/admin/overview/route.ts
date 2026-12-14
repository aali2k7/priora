import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AutomationService } from "@/lib/automation-service";

export const dynamic = "force-dynamic";

function isAdminEmail(email?: string | null): { allowed: boolean; restricted: boolean } {
  const raw = (process.env.ADMIN_EMAIL || "").trim();
  if (!raw) {
    return { allowed: true, restricted: false };
  }
  const allowList = raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return {
    allowed: Boolean(email && allowList.includes(email.toLowerCase())),
    restricted: true,
  };
}

export async function GET() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const adminCheck = isAdminEmail(session.user.email);
    if (!adminCheck.allowed) {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 });
    }

    const startedAt = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const dbLatencyMs = Date.now() - startedAt;

    const [
      userCount,
      accountCount,
      threadCount,
      emailCount,
      scheduledCount,
      ruleCount,
      logCount,
      accounts,
      recentLogs,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.gmailAccount.count(),
      prisma.thread.count(),
      prisma.email.count(),
      prisma.scheduledEmail.count(),
      prisma.automationRule.count(),
      prisma.automationLog.count(),
      prisma.gmailAccount.findMany({
        take: 20,
        orderBy: { updatedAt: "desc" },
        include: {
          syncState: true,
          _count: { select: { threads: true, emails: true } },
        },
      }),
      prisma.automationLog.findMany({
        take: 10,
        orderBy: { createdAt: "desc" },
        include: {
          rule: { select: { name: true } },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      adminRestricted: adminCheck.restricted,
      currentUserEmail: session.user.email,
      isKillSwitchActive: AutomationService.isKillSwitchActive(session.user.id),
      systemHealth: {
        dbConnected: true,
        dbLatencyMs,
        env: {
          database: Boolean(process.env.DATABASE_URL),
          googleOAuth: Boolean(
            process.env.GOOGLE_CLIENT_ID &&
              !process.env.GOOGLE_CLIENT_ID.includes("your-google-client-id") &&
              process.env.GOOGLE_CLIENT_SECRET
          ),
          betterAuthSecret: Boolean(process.env.BETTER_AUTH_SECRET),
          groqAi: Boolean(process.env.GROQ_API_KEY),
          geminiAi: Boolean(process.env.GEMINI_API_KEY),
          gmailPubSub: Boolean(process.env.GMAIL_PUBSUB_TOPIC_NAME),
          adminLock: adminCheck.restricted,
        },
      },
      stats: {
        users: userCount,
        gmailAccounts: accountCount,
        threads: threadCount,
        emails: emailCount,
        scheduledEmails: scheduledCount,
        automationRules: ruleCount,
        automationLogs: logCount,
      },
      accounts: accounts.map((a) => ({
        id: a.id,
        email: a.email,
        lastSyncedAt: a.lastSyncedAt,
        hasWatch: Boolean(a.historyId),
        syncStatus: a.syncState?.status || "idle",
        syncUpdatedAt: a.syncState?.updatedAt || null,
        threadCount: a._count.threads,
        emailCount: a._count.emails,
      })),
      recentLogs: recentLogs.map((l) => ({
        id: l.id,
        ruleName: l.rule?.name || "System Rule",
        actionTaken: l.actionExecuted,
        status: l.status,
        senderEmail: l.senderEmail || "Unknown",
        subject: l.emailSubject || "(No Subject)",
        createdAt: l.createdAt,
      })),
    });
  } catch (error) {
    console.error("[GET /api/admin/overview] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load admin overview" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const adminCheck = isAdminEmail(session.user.email);
    if (!adminCheck.allowed) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    if (body?.action === "heal-syncs") {
      const updated = await prisma.syncState.updateMany({
        where: { status: "syncing" },
        data: { status: "completed" },
      });
      return NextResponse.json({
        success: true,
        message: `Reset ${updated.count} stuck sync state(s) to completed.`,
      });
    }

    return NextResponse.json({ success: false, error: "Unknown admin action" }, { status: 400 });
  } catch (error) {
    console.error("[POST /api/admin/overview] Error:", error);
    return NextResponse.json({ success: false, error: "Admin action failed" }, { status: 500 });
  }
}
