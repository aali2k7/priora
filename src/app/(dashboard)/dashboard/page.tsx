import React, { Suspense } from "react";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { AIService } from "@/server/services/ai-service";
import { DashboardClientView } from "@/components/features/dashboard/dashboard-client-view";
import { NetworkAwareLoader } from "@/components/ui/network-aware-loader";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Overview — Priora",
  description: "Morning Executive Briefing & Top Urgent Priorities",
};

async function DashboardDataShell() {
  const session = await auth.api
    .getSession({ headers: await headers() })
    .catch(() => null);

  const briefing = await AIService.getExecutiveBriefing(session?.user?.id);
  return <DashboardClientView initialBriefing={briefing} />;
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<NetworkAwareLoader title="Preparing your overview..." />}>
      <DashboardDataShell />
    </Suspense>
  );
}
