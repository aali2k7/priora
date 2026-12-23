import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { ScheduledEmailService } from "@/server/services/scheduled-email-service";
import { scheduleProcessSchema } from "@/lib/validators";

function hasValidCronSecret(request: Request): boolean {
  const cronSecret = (process.env.CRON_SECRET || "").trim();
  if (!cronSecret) return false;
  const authHeader = request.headers.get("authorization") || "";
  if (!authHeader.startsWith("Bearer ")) return false;
  const token = authHeader.slice(7).trim();
  const bufA = Buffer.from(token);
  const bufB = Buffer.from(cronSecret);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function resolveProcessorScope(request: Request): Promise<
  | { authorized: true; userId?: string }
  | { authorized: false }
> {
  if (hasValidCronSecret(request)) {
    return { authorized: true };
  }

  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (session?.user?.id) {
    // Interactive user triggers may only process their own due scheduled emails
    return { authorized: true, userId: session.user.id };
  }

  return { authorized: false };
}

export async function POST(request: Request) {
  try {
    const scope = await resolveProcessorScope(request);
    if (!scope.authorized) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const rawBody = await request.json().catch(() => ({}));
    const parsed = scheduleProcessSchema.safeParse(rawBody);
    const workerId =
      (parsed.success && parsed.data.workerId) || `cron_${Date.now()}`;

    const summary = await ScheduledEmailService.processDueScheduledEmails(
      workerId,
      scope.userId
    );

    return NextResponse.json({
      success: true,
      data: summary,
    });
  } catch (error: unknown) {
    console.error("[POST /api/gmail/schedule/process] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to process scheduled emails" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const scope = await resolveProcessorScope(request);
    if (!scope.authorized) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const summary = await ScheduledEmailService.processDueScheduledEmails(
      "get_trigger",
      scope.userId
    );
    return NextResponse.json({
      success: true,
      data: summary,
    });
  } catch (error: unknown) {
    console.error("[GET /api/gmail/schedule/process] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to process scheduled emails" },
      { status: 500 }
    );
  }
}
