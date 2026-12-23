import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { syncUserGmailInbox } from "@/server/services/gmail-sync";
import { gmailSyncSchema } from "@/lib/validators";

export async function POST(req: Request) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: No active session" },
        { status: 401 }
      );
    }

    const rawBody = await req.json().catch(() => ({}));
    const parsed = gmailSyncSchema.safeParse(rawBody);
    const force = parsed.success ? parsed.data.force : true;

    const result = await syncUserGmailInbox(session.user.id, { force });
    return NextResponse.json(result);
  } catch (error) {
    console.error("[POST /api/gmail/sync] Internal error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error during Gmail sync" },
      { status: 500 }
    );
  }
}
