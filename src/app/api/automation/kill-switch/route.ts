import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { AutomationService } from "@/server/services/automation-service";
import { killSwitchSchema } from "@/lib/validators";

export async function GET() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const isFrozen = AutomationService.isKillSwitchActive(session.user.id);
    return NextResponse.json({ success: true, isKillSwitchActive: isFrozen });
  } catch (error: unknown) {
    console.error("[GET /api/automation/kill-switch] Error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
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
    const parsed = killSwitchSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Invalid kill-switch payload: 'freeze' must be a boolean" },
        { status: 400 }
      );
    }

    const { freeze } = parsed.data;
    AutomationService.setEmergencyKillSwitch(session.user.id, freeze);

    return NextResponse.json({
      success: true,
      isKillSwitchActive: freeze,
      message: freeze
        ? "Emergency Kill Switch activated: all automated replies frozen immediately."
        : "Emergency Kill Switch deactivated: automation resumed.",
    });
  } catch (error: unknown) {
    console.error("[POST /api/automation/kill-switch] Error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
