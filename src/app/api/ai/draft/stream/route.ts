import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { streamDraftWithGroq, isAIAvailable } from "@/lib/gemini";
import { ToneModifier } from "@/types/ai";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const threadId = typeof body?.threadId === "string" ? body.threadId : "";
    const tone = (typeof body?.tone === "string" ? body.tone : "concise") as ToneModifier;
    const customInstructions =
      typeof body?.instruction === "string" ? body.instruction.trim() : undefined;

    if (!threadId) {
      return NextResponse.json({ error: "threadId is required" }, { status: 400 });
    }

    const thread = await prisma.thread.findFirst({
      where: {
        OR: [{ id: threadId }, { gmailThreadId: threadId }],
        account: { userId: session.user.id },
      },
      include: {
        emails: {
          orderBy: { internalDate: "asc" },
          take: 15,
          select: {
            fromName: true,
            fromEmail: true,
            toName: true,
            toEmail: true,
            internalDate: true,
            snippet: true,
            bodyText: true,
          },
        },
      },
    });

    if (!thread) {
      return NextResponse.json({ error: "Thread not found" }, { status: 404 });
    }

    if (!isAIAvailable()) {
      return NextResponse.json({ error: "AI service unavailable" }, { status: 503 });
    }

    const messages = thread.emails.map((e) => ({
      sender: e.fromName || e.fromEmail,
      recipient: e.toName || e.toEmail || "",
      timestamp: e.internalDate ? new Date(e.internalDate).toLocaleString() : "",
      snippet: e.snippet || "",
      bodyText: e.bodyText || e.snippet || "",
    }));

    if (messages.length === 0 && thread.snippet) {
      messages.push({
        sender: "Sender",
        recipient: "Me",
        timestamp: "Recent",
        snippet: thread.snippet,
        bodyText: thread.snippet,
      });
    }

    const stream = await streamDraftWithGroq(
      thread.subject || "(No Subject)",
      messages,
      tone,
      customInstructions
    );

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("[POST /api/ai/draft/stream] Error:", error);
    return NextResponse.json(
      { error: "Failed to stream AI draft" },
      { status: 500 }
    );
  }
}
