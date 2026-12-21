import React from "react";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { AIService } from "@/server/services/ai-service";
import { DashboardClientView } from "@/components/features/dashboard/dashboard-client-view";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Executive Briefing — Priora",
  description: "Morning Executive Briefing & Top Urgent Priorities",
};

export default async function DashboardPage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  }).catch(() => null);

  const briefing = await AIService.getExecutiveBriefing(session?.user?.id);

  return <DashboardClientView initialBriefing={briefing} />;
}
