import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { ScheduledEmailService } from "@/server/services/scheduled-email-service";
import { prisma } from "@/lib/prisma";
import { scheduleEmailSchema } from "@/lib/validators";

const KNOWN_CLIENT_ERRORS = new Set([
  "Scheduled email not found.",
  "Email has already been sent.",
  "Email is currently being dispatched and cannot be cancelled.",
  "Scheduled time must be in the future.",
  "Cannot reschedule an already sent email.",
]);

export async function GET() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const scheduledEmails = await ScheduledEmailService.getScheduledEmails(
      session.user.id
    );

    return NextResponse.json({
      success: true,
      data: scheduledEmails,
    });
  } catch (error: unknown) {
    console.error("[GET /api/gmail/schedule] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load scheduled emails" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = scheduleEmailSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message || "Invalid schedule payload" },
        { status: 400 }
      );
    }

    const payload = parsed.data;

    // 1. Handle Cancel Action
    if (payload.action === "cancel") {
      const cancelled = await ScheduledEmailService.cancelScheduledEmail(
        session.user.id,
        payload.scheduledId
      );
      return NextResponse.json({ success: true, data: cancelled });
    }

    // 2. Handle Reschedule Action
    if (payload.action === "reschedule") {
      const rescheduled = await ScheduledEmailService.rescheduleEmail(
        session.user.id,
        payload.scheduledId,
        payload.newScheduledAt,
        payload.userTimezone,
        payload.userFormattedTime
      );
      return NextResponse.json({ success: true, data: rescheduled });
    }

    // 3. Handle New Scheduled Email Creation
    const { to, subject, bodyText, cc, bcc, threadId, scheduledAt, userTimezone, userFormattedTime } =
      payload;

    if (Date.parse(scheduledAt) <= Date.now()) {
      return NextResponse.json(
        { success: false, error: "Scheduled time must be in the future." },
        { status: 400 }
      );
    }

    // Resolve active Gmail account for user
    const gmailAccount = await prisma.gmailAccount.findFirst({
      where: { userId: session.user.id },
    });

    if (!gmailAccount) {
      return NextResponse.json(
        { success: false, error: "No connected Gmail account found for this user." },
        { status: 400 }
      );
    }

    // Verify ownership of threadId if provided
    let resolvedThreadId: string | undefined;
    if (threadId) {
      const ownedThread = await prisma.thread.findFirst({
        where: {
          OR: [{ id: threadId }, { gmailThreadId: threadId }],
          account: { userId: session.user.id },
        },
        select: { id: true },
      });
      if (!ownedThread) {
        return NextResponse.json(
          { success: false, error: "Thread not found or unauthorized" },
          { status: 404 }
        );
      }
      resolvedThreadId = ownedThread.id;
    }

    const resolvedTo =
      to && (Array.isArray(to) ? to.length > 0 : to.length > 0)
        ? to
        : gmailAccount.email;

    const scheduled = await ScheduledEmailService.createScheduledEmail({
      userId: session.user.id,
      accountId: gmailAccount.id,
      threadId: resolvedThreadId,
      to: resolvedTo,
      cc,
      bcc,
      subject: subject || "(No Subject)",
      bodyText,
      scheduledAt,
      userTimezone: userTimezone || "UTC",
      userFormattedTime: userFormattedTime || undefined,
    });

    return NextResponse.json({
      success: true,
      scheduledId: scheduled.id,
      scheduledAt: scheduled.scheduledAt,
      status: scheduled.status,
    });
  } catch (error: unknown) {
    if (error instanceof Error && KNOWN_CLIENT_ERRORS.has(error.message)) {
      const status = error.message === "Scheduled email not found." ? 404 : 400;
      return NextResponse.json({ success: false, error: error.message }, { status });
    }
    console.error("[POST /api/gmail/schedule] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to manage scheduled email" },
      { status: 500 }
    );
  }
}
