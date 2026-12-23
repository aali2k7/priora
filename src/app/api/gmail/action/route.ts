import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { sendGmailReply, modifyGmailThreadLabels } from "@/server/services/gmail-service";
import { gmailActionSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = gmailActionSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid action payload" },
        { status: 400 }
      );
    }

    const { action, threadId, value, archiveAfterSend } = parsed.data;

    const thread = await prisma.thread.findFirst({
      where: {
        OR: [{ id: threadId }, { gmailThreadId: threadId }],
        account: { userId: session.user.id },
      },
    });

    if (!thread) {
      return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    }

    if (action === "archive") {
      await prisma.thread.update({
        where: { id: thread.id },
        data: { isArchived: true },
      });

      // Synchronize label removal with live Gmail
      modifyGmailThreadLabels(session.user.id, thread.gmailThreadId, [], ["INBOX"]).catch((e) =>
        console.warn("[POST /api/gmail/action] Live Gmail archive label update warning:", e)
      );

      return NextResponse.json({ success: true, message: "Thread archived" });
    }

    if (action === "snooze") {
      let snoozedUntil: Date | null = null;
      if (value) {
        const parsedTs = Date.parse(value);
        if (Number.isNaN(parsedTs)) {
          return NextResponse.json(
            { error: "Invalid snooze timestamp" },
            { status: 400 }
          );
        }
        snoozedUntil = new Date(parsedTs);
      }
      await prisma.thread.update({
        where: { id: thread.id },
        data: { isSnoozed: true, snoozedUntil },
      });
      return NextResponse.json({ success: true, message: "Thread snoozed" });
    }

    if (action === "markRead") {
      await prisma.thread.update({
        where: { id: thread.id },
        data: { isUnread: false },
      });

      // Synchronize label removal with live Gmail
      modifyGmailThreadLabels(session.user.id, thread.gmailThreadId, [], ["UNREAD"]).catch((e) =>
        console.warn("[POST /api/gmail/action] Live Gmail markRead label update warning:", e)
      );

      return NextResponse.json({ success: true, message: "Marked as read" });
    }

    if (action === "reply") {
      if (!value || typeof value !== "string" || !value.trim()) {
        return NextResponse.json(
          { error: "Reply text content cannot be empty" },
          { status: 400 }
        );
      }

      const result = await sendGmailReply(
        session.user.id,
        thread.id,
        value.trim(),
        archiveAfterSend !== false
      );

      if (!result.success) {
        return NextResponse.json(
          { error: result.error || "Failed to send Gmail reply" },
          { status: 500 }
        );
      }

      return NextResponse.json({
        success: true,
        message: "Reply sent successfully",
        messageId: result.messageId,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error: unknown) {
    console.error("[POST /api/gmail/action] Error:", error);
    return NextResponse.json({ error: "Failed to process thread action" }, { status: 500 });
  }
}

