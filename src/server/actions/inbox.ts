"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { modifyGmailThreadLabels } from "@/server/services/gmail-service";
import { syncUserGmailInbox } from "@/server/services/gmail-sync";
import { safeIdSchema } from "@/lib/validators";

async function requireSessionUser() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user) {
    throw new Error("Unauthorized");
  }
  return session.user;
}

export async function performThreadAction(
  threadId: string,
  action: "archive" | "snooze" | "mark_read"
) {
  const user = await requireSessionUser();
  const idCheck = safeIdSchema.safeParse(threadId);
  if (!idCheck.success || !["archive", "snooze", "mark_read"].includes(action)) {
    return { success: false, error: "Invalid action parameters" };
  }
  const thread = await prisma.thread.findFirst({
    where: {
      OR: [{ id: idCheck.data }, { gmailThreadId: idCheck.data }],
      account: { userId: user.id },
    },
    select: { id: true, gmailThreadId: true },
  });

  if (!thread) {
    return { success: false, error: "Thread not found" };
  }

  if (action === "archive") {
    await modifyGmailThreadLabels(user.id, thread.gmailThreadId, [], ["INBOX"]);
    await prisma.thread.update({
      where: { id: thread.id },
      data: { isArchived: true },
    });
  } else if (action === "snooze") {
    await prisma.thread.update({
      where: { id: thread.id },
      data: { isSnoozed: true },
    });
  } else if (action === "mark_read") {
    await modifyGmailThreadLabels(user.id, thread.gmailThreadId, [], ["UNREAD"]);
    await prisma.thread.update({
      where: { id: thread.id },
      data: { isUnread: false },
    });
  }

  revalidatePath("/inbox");
  revalidatePath("/dashboard");
  return { success: true };
}

export async function syncInboxAction(force = true) {
  const user = await requireSessionUser();
  const result = await syncUserGmailInbox(user.id, { force });
  revalidatePath("/inbox");
  revalidatePath("/dashboard");
  return result;
}
