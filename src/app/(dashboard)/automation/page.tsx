import React, { Suspense } from "react";
import { AutomationAuditLogView } from "@/components/features/automation/automation-audit-log";
import { NetworkAwareLoader } from "@/components/ui/network-aware-loader";

export const metadata = {
  title: "Automation — Priora",
  description: "Auto-reply rules, smart triage presets, and safety audit log.",
};

export default function AutomationPage() {
  return (
    <div className="flex h-full w-full overflow-y-auto custom-scrollbar">
      <Suspense fallback={<NetworkAwareLoader title="Loading automation studio..." />}>
        <AutomationAuditLogView />
      </Suspense>
    </div>
  );
}
