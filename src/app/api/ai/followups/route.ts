import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { FollowUpService } from "@/server/services/followup-service";
import { followupPostSchema } from "@/lib/validators";

export async function GET(request: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const rawMinDays = Number(searchParams.get("minDays"));
    const minDays = Number.isFinite(rawMinDays)
      ? Math.min(30, Math.max(1, Math.floor(rawMinDays)))
      : 2;

    const candidates = await FollowUpService.detectFollowUpCandidates(
      session.user.id,
      minDays
    );

    return NextResponse.json({ success: true, data: candidates });
  } catch (error: unknown) {
    console.error("[GET /api/ai/followups] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load follow-up candidates" },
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
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = followupPostSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Valid threadId is required" },
        { status: 400 }
      );
    }

    const draft = await FollowUpService.generateFollowUpDraft(
      session.user.id,
      parsed.data.threadId
    );

    return NextResponse.json({ success: true, draft });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === "Thread not found or unauthorized") {
      return NextResponse.json({ error: "Thread not found or unauthorized" }, { status: 404 });
    }
    console.error("[POST /api/ai/followups] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to generate follow-up draft" },
      { status: 500 }
    );
  }
}
