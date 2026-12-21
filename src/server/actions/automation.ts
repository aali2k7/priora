"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  AutomationService,
  CreateRuleInput,
  RuleAction,
} from "@/server/services/automation-service";
import { automationRuleSchema, safeIdSchema } from "@/lib/validators";

async function requireSessionUser() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user) {
    throw new Error("Unauthorized");
  }
  return session.user;
}

export async function getAutomationStateAction() {
  const user = await requireSessionUser();
  const [rules, logs] = await Promise.all([
    AutomationService.getRules(user.id),
    prisma.automationLog.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { rule: { select: { id: true, name: true } } },
    }),
  ]);

  return {
    rules: rules.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      isActive: r.isActive,
      totalTriggered: r.totalTriggered,
      lastTriggeredAt: r.lastTriggeredAt ? r.lastTriggeredAt.toISOString() : null,
    })),
    logs: logs.map((l) => ({
      id: l.id,
      rule: l.rule ? { id: l.rule.id, name: l.rule.name } : null,
      emailSubject: l.emailSubject,
      senderEmail: l.senderEmail,
      actionExecuted: l.actionExecuted,
      status: l.status as "SUCCESS" | "BLOCKED_GUARDRAIL" | "ERROR",
      createdAt: l.createdAt.toISOString(),
    })),
    isKillSwitchActive: AutomationService.isKillSwitchActive(user.id),
  };
}

export async function createAutomationRuleAction(input: CreateRuleInput) {
  const user = await requireSessionUser();
  const parsed = automationRuleSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "Invalid rule configuration" };
  }

  const rule = await AutomationService.createRule(user.id, {
    ...parsed.data,
    actions: parsed.data.actions as unknown as RuleAction[],
  });

  revalidatePath("/automation");
  return { success: true, id: rule.id };
}

export async function toggleAutomationRuleAction(id: string, isActive: boolean) {
  const user = await requireSessionUser();
  const idCheck = safeIdSchema.safeParse(id);
  if (!idCheck.success || typeof isActive !== "boolean") {
    return { success: false, error: "Invalid rule parameters" };
  }
  await prisma.automationRule.updateMany({
    where: { id: idCheck.data, userId: user.id },
    data: { isActive },
  });
  revalidatePath("/automation");
  return { success: true };
}

export async function deleteAutomationRuleAction(id: string) {
  const user = await requireSessionUser();
  const idCheck = safeIdSchema.safeParse(id);
  if (!idCheck.success) {
    return { success: false, error: "Invalid rule ID" };
  }
  await prisma.automationRule.deleteMany({
    where: { id: idCheck.data, userId: user.id },
  });
  revalidatePath("/automation");
  return { success: true };
}

export async function toggleKillSwitchAction(freeze: boolean) {
  const user = await requireSessionUser();
  AutomationService.setEmergencyKillSwitch(user.id, freeze);
  revalidatePath("/automation");
  return {
    success: true,
    isKillSwitchActive: freeze,
    message: freeze
      ? "All automated rules paused immediately."
      : "Automation rules resumed.",
  };
}
