import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { AIService } from "@/server/services/ai-service";
import { ToneModifier } from "@/types/ai";
import { prisma } from "@/lib/prisma";
import { draftPostSchema, safeIdSchema, toneSchema } from "@/lib/validators";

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
    const toneCheck = toneSchema.safeParse(searchParams.get("tone") || "concise");

    if (!idCheck.success) {
      return NextResponse.json(
        { error: "Valid threadId query parameter is required" },
        { status: 400 }
      );
    }

    const threadId = idCheck.data;
    const tone: ToneModifier = toneCheck.success ? toneCheck.data : "concise";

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
      return NextResponse.json(
        { error: "Thread not found or unauthorized" },
        { status: 404 }
      );
    }

    const draft = await AIService.getDraftResponse(thread.id, tone);
    return NextResponse.json({ draft });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to generate AI draft";
    console.error("[GET /api/ai/draft] Error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rawBody = await request.json().catch(() => null);
    const parsedBody = draftPostSchema.safeParse(rawBody);
    if (!parsedBody.success) {
      return NextResponse.json(
        { error: parsedBody.error.issues[0]?.message || "Invalid draft payload" },
        { status: 400 }
      );
    }

    const {
      instruction,
      prompt,
      topic,
      recipient,
      to,
      subject,
      tone,
      bodyText,
      threadId,
      availabilitySlots,
    } = parsedBody.data;

    const selectedTone = (tone as ToneModifier) || "concise";
    let userInstruction = (
      instruction ||
      prompt ||
      topic ||
      subject ||
      bodyText ||
      ""
    ).trim();

    // If availabilitySlots are provided, append explicit grounding instructions
    if (availabilitySlots && Array.isArray(availabilitySlots) && availabilitySlots.length > 0) {
      const slotsList = availabilitySlots
        .map((s: { formattedLocal?: string; start?: string }) => `- ${s.formattedLocal || s.start}`)
        .join("\n");
      userInstruction += `\n\n[MANDATORY CALENDAR GROUNDING]: Propose the following exact available meeting time slots (DO NOT invent other times):\n${slotsList}`;
    }

    if (!userInstruction && !threadId) {
      return NextResponse.json(
        {
          error:
            "Please provide an instruction or subject for the AI to generate a draft.",
        },
        { status: 400 }
      );
    }

    // If threadId is provided and no custom instruction, generate reply draft for thread
    if (threadId && !userInstruction) {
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
        return NextResponse.json(
          { error: "Thread not found or unauthorized" },
          { status: 404 }
        );
      }

      const draft = await AIService.getDraftResponse(thread.id, selectedTone);
      return NextResponse.json({ draft });
    }

    // Otherwise, generate a completely NEW email draft using the user's instruction
    const draft = await AIService.generateNewEmailDraft({
      instruction: userInstruction,
      recipient: recipient || to || undefined,
      subject: subject || undefined,
      tone: selectedTone,
      senderName: session.user.name || undefined,
    });

    return NextResponse.json({ draft });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to generate AI draft";
    console.error("[POST /api/ai/draft] Error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
