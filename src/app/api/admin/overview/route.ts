import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AutomationService } from "@/server/services/automation-service";

export const dynamic = "force-dynamic";

async function verifyOwnerAccess(sessionUser: { id: string; email?: string | null }) {
  const raw = (process.env.ADMIN_EMAIL || "").trim();
  if (raw) {
    const allowList = raw
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
    const allowed = Boolean(sessionUser.email && allowList.includes(sessionUser.email.toLowerCase()));
    return { allowed, restrictedBy: "env" as const, ownerEmail: allowList[0] || sessionUser.email || "" };
  }

  // If ADMIN_EMAIL is not explicitly set, lock strictly to the first/oldest registered owner user in Neon DB
  const firstUser = await prisma.user.findFirst({
    orderBy: { createdAt: "asc" },
    select: { id: true, email: true },
  });

  if (!firstUser) {
    return { allowed: true, restrictedBy: "owner" as const, ownerEmail: sessionUser.email || "" };
  }

  const allowed =
    firstUser.id === sessionUser.id ||
    (Boolean(sessionUser.email) && firstUser.email.toLowerCase() === sessionUser.email!.toLowerCase());

  return { allowed, restrictedBy: "owner" as const, ownerEmail: firstUser.email };
}

export async function GET() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return NextResponse.json({ error: "Please sign in to access /admin." }, { status: 401 });
    }

    const access = await verifyOwnerAccess(session.user);
    if (!access.allowed) {
      return NextResponse.json(
        { error: "Owner access only. Your account is not authorized for /admin." },
        { status: 403 }
      );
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
      users,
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
      prisma.user.findMany({
        take: 30,
        orderBy: { createdAt: "asc" },
        include: {
          _count: { select: { gmailAccounts: true, automationRules: true } },
        },
      }),
      prisma.gmailAccount.findMany({
        take: 30,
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
      restrictedBy: access.restrictedBy,
      ownerEmail: access.ownerEmail,
      currentUserEmail: session.user.email,
      currentUserId: session.user.id,
      isKillSwitchActive: AutomationService.isKillSwitchActive(session.user.id),
      systemHealth: {
        provider: "Neon PostgreSQL",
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
      users: users.map((u) => ({
        id: u.id,
        name: u.name || "Unnamed User",
        email: u.email,
        createdAt: u.createdAt,
        gmailCount: u._count.gmailAccounts,
        ruleCount: u._count.automationRules,
        isOwner: u.email.toLowerCase() === access.ownerEmail.toLowerCase(),
      })),
      accounts: accounts.map((a) => ({
        id: a.id,
        email: a.email,
        lastSyncedAt: a.lastSyncedAt,
        hasWatch: Boolean(a.historyId),
        syncStatus: a.syncState?.status || "idle",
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

    const access = await verifyOwnerAccess(session.user);
    if (!access.allowed) {
      return NextResponse.json({ error: "Forbidden: Owner access only" }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const action = body?.action;

    if (action === "heal-syncs") {
      const updated = await prisma.syncState.updateMany({
        where: { status: "syncing" },
        data: { status: "completed" },
      });
      return NextResponse.json({
        success: true,
        message: `Reset ${updated.count} stuck sync state(s) in Neon DB.`,
      });
    }

    if (action === "add-account") {
      const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
      const name = typeof body?.name === "string" ? body.name.trim() : "";

      if (!email || !email.includes("@")) {
        return NextResponse.json({ success: false, error: "Enter a valid email address." }, { status: 400 });
      }

      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        return NextResponse.json({ success: false, error: "An account with this email already exists." }, { status: 409 });
      }

      const created = await prisma.user.create({
        data: {
          email,
          name: name || email.split("@")[0],
          emailVerified: false,
        },
      });

      return NextResponse.json({
        success: true,
        message: `Added account ${created.email} to Neon PostgreSQL.`,
      });
    }

    if (action === "remove-user") {
      const userId = typeof body?.userId === "string" ? body.userId : "";
      if (!userId || userId === session.user.id) {
        return NextResponse.json(
          { success: false, error: "Cannot delete the currently signed-in owner account." },
          { status: 400 }
        );
      }

      await prisma.user.delete({ where: { id: userId } });
      return NextResponse.json({
        success: true,
        message: "Account removed from Neon PostgreSQL.",
      });
    }

    if (action === "remove-gmail") {
      const gmailAccountId = typeof body?.gmailAccountId === "string" ? body.gmailAccountId : "";
      if (!gmailAccountId) {
        return NextResponse.json({ success: false, error: "Missing gmailAccountId" }, { status: 400 });
      }

      await prisma.gmailAccount.delete({ where: { id: gmailAccountId } });
      return NextResponse.json({
        success: true,
        message: "Disconnected Gmail mailbox and cleared its cached threads.",
      });
    }

    return NextResponse.json({ success: false, error: "Unknown admin action" }, { status: 400 });
  } catch (error) {
    console.error("[POST /api/admin/overview] Error:", error);
    return NextResponse.json({ success: false, error: "Admin action failed" }, { status: 500 });
  }
}
