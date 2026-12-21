import React, { Suspense } from "react";
import { ProductivityInsightsView } from "@/components/features/dashboard/productivity-insights-view";
import { NetworkAwareLoader } from "@/components/ui/network-aware-loader";

export const metadata = {
  title: "Insights — Priora",
  description: "Inbox distribution, focus continuity, and response pace analytics.",
};

export default function InsightsPage() {
  return (
    <div className="flex h-full w-full overflow-hidden">
      <Suspense fallback={<NetworkAwareLoader title="Loading insights..." />}>
        <ProductivityInsightsView />
      </Suspense>
    </div>
  );
}
