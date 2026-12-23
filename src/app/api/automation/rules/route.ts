import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AutomationService } from "@/server/services/automation-service";
import { automationRulePatchSchema, automationRuleSchema, safeIdSchema } from "@/lib/validators";

export async function GET() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rules = await AutomationService.getRules(session.user.id);
    return NextResponse.json({ success: true, data: rules });
  } catch (error: unknown) {
    console.error("[GET /api/automation/rules] Error:", error);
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
    const parsed = automationRuleSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid automation rule payload" },
        { status: 400 }
      );
    }

    const { name, description, conditions, actions, priorityOrder, isActive } = parsed.data;

    const rule = await AutomationService.createRule(session.user.id, {
      name,
      description,
      conditions,
      actions: actions as unknown as import("@/server/services/automation-service").RuleAction[],
      priorityOrder,
      isActive,
    });

    return NextResponse.json({ success: true, data: rule });
  } catch (error: unknown) {
    console.error("[POST /api/automation/rules] Error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = automationRulePatchSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Missing or invalid id or isActive" },
        { status: 400 }
      );
    }

    const updated = await prisma.automationRule.updateMany({
      where: { id: parsed.data.id, userId: session.user.id },
      data: { isActive: parsed.data.isActive },
    });

    return NextResponse.json({ success: true, count: updated.count });
  } catch (error: unknown) {
    console.error("[PATCH /api/automation/rules] Error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const idCheck = safeIdSchema.safeParse(searchParams.get("id") || "");
    if (!idCheck.success) {
      return NextResponse.json({ error: "Invalid rule id" }, { status: 400 });
    }

    await prisma.automationRule.deleteMany({
      where: { id: idCheck.data, userId: session.user.id },
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("[DELETE /api/automation/rules] Error:", error);
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 });
  }
}
