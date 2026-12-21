import React, { Suspense } from "react";
import { ThreePaneWorkspace } from "@/components/features/inbox/three-pane-workspace";
import { NetworkAwareLoader } from "@/components/ui/network-aware-loader";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Inbox — Priora",
  description: "Focused email triage and reply workspace",
};

interface InboxPageProps {
  searchParams: Promise<{ threadId?: string; action?: string; view?: string }>;
}

export default async function InboxPage({ searchParams }: InboxPageProps) {
  const resolvedParams = await searchParams;

  return (
    <div className="h-full w-full">
      <Suspense fallback={<NetworkAwareLoader title="Loading inbox..." />}>
        <ThreePaneWorkspace
          initialThreads={[]}
          initialThreadId={resolvedParams.threadId}
          initialAction={resolvedParams.action}
          initialView={resolvedParams.view as "inbox" | "focused" | "archived" | undefined}
        />
      </Suspense>
    </div>
  );
}
