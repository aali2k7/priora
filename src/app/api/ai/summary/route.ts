import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { AIService } from "@/server/services/ai-service";
import { prisma } from "@/lib/prisma";
import { safeIdSchema } from "@/lib/validators";

export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const idCheck = safeIdSchema.safeParse(searchParams.get("threadId") || "");

    if (!idCheck.success) {
      return NextResponse.json(
        { error: "Valid threadId query parameter is required" },
        { status: 400 }
      );
    }

    const threadId = idCheck.data;

    // Verify thread ownership
    const thread = await prisma.thread.findFirst({
      where: {
        OR: [{ id: threadId }, { gmailThreadId: threadId }],
        account: {
          userId: session.user.id,
        },
      },
      select: { id: true },
    });

    if (!thread) {
      return NextResponse.json({ error: "Thread not found or unauthorized" }, { status: 404 });
    }

    const summary = await AIService.getThreadSummary(thread.id);
    return NextResponse.json({ summary });
  } catch (error: unknown) {
    console.error("[GET /api/ai/summary] Error:", error);
    return NextResponse.json(
      { error: "Failed to get thread summary" },
      { status: 500 }
    );
  }
}
