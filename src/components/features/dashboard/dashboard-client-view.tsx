"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { EmailThread } from "@/types/email";
import { ExecutiveBriefing } from "@/types/ai";
import { HighPriorityFeed } from "./high-priority-feed";
import { NetworkAwareLoader } from "@/components/ui/network-aware-loader";
import { getCachedThreads, setCachedThreads } from "@/lib/client-cache";

const WaitingOnRadar = dynamic(
  () => import("./waiting-on-radar").then((m) => m.WaitingOnRadar),
  {
    ssr: false,
    loading: () => <div className="glass-card rounded-2xl p-6 h-48 skeleton-shimmer" />,
  }
);

const Liquid3DOrb = dynamic(
  () => import("@/components/ui/liquid-3d-orb").then((m) => m.Liquid3DOrb),
  { ssr: false }
);

interface DashboardClientViewProps {
  initialBriefing: ExecutiveBriefing;
}

export function DashboardClientView({ initialBriefing }: DashboardClientViewProps) {
  const [threads, setThreads] = useState<EmailThread[]>([]);
  const [briefing, setBriefing] = useState<ExecutiveBriefing>(initialBriefing);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    let ignore = false;

    async function loadData() {
      const cached = getCachedThreads();
      if (cached && cached.length > 0 && !ignore) {
        setThreads(cached);
        setIsLoading(false);
      }

      try {
        const [threadsRes, briefingRes] = await Promise.all([
          fetch("/api/gmail/threads"),
          fetch("/api/ai/briefing"),
        ]);

        if (threadsRes.ok && !ignore) {
          const data = await threadsRes.json();
          setIsSyncing(!!data.isSyncing);
          if (data.threads) {
            setThreads(data.threads);
            setCachedThreads(data.threads);
          }
        }

        if (briefingRes.ok && !ignore) {
          const bData = await briefingRes.json();
          if (bData.briefing) {
            setBriefing(bData.briefing);
          }
        }
      } catch (err) {
        console.error("[Dashboard] Error loading data:", err);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    const microId = queueMicrotask(() => {
      void loadData();
    });
    void microId;

    const handleRefresh = () => {
      void loadData();
    };
    window.addEventListener("priora-email-synced", handleRefresh);
    window.addEventListener("priora-email-sent", handleRefresh);

    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource("/api/events");
      eventSource.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === "new-email" || payload.type === "sync-complete") {
            void loadData();
          }
        } catch {
          // heartbeat
        }
      };
    } catch {
      // ignore
    }

    return () => {
      ignore = true;
      window.removeEventListener("priora-email-synced", handleRefresh);
      window.removeEventListener("priora-email-sent", handleRefresh);
      if (eventSource) eventSource.close();
    };
  }, []);

  if (isLoading && threads.length === 0) {
    return (
      <NetworkAwareLoader
        title="Preparing your overview..."
        onRetry={() => window.location.reload()}
      />
    );
  }

  const activeThreads = threads.filter((t) => !t.isArchived);
  const urgentThreads = activeThreads.filter(
    (t) =>
      t.priority === "urgent" ||
      t.category === "action_required" ||
      (typeof t.urgencyScore === "number" && t.urgencyScore >= 70)
  );
  const urgentCount = urgentThreads.length;
  const unreadCount = activeThreads.filter((t) => t.isUnread).length;
  const handledCount = threads.filter((t) => t.isArchived).length;

  const headline =
    activeThreads.length === 0
      ? "Syncing your inbox."
      : urgentCount > 0
      ? `${urgentCount} ${urgentCount === 1 ? "message needs" : "messages need"} your reply.`
      : "Your inbox is calm and clear.";

  return (
    <div className="p-6 md:p-10 space-y-8 max-w-5xl mx-auto animate-enter">
      {/* 1. Lusion-Inspired Editorial Hero Card with Crosshairs & Liquid 3D Orb */}
      <section className="relative glass-card rounded-3xl px-7 py-7 md:px-10 md:py-9 flex flex-col md:flex-row md:items-center justify-between gap-6 overflow-hidden">
        <span aria-hidden="true" className="crosshair-mark absolute top-4 left-4" />
        <span aria-hidden="true" className="crosshair-mark absolute top-4 right-4" />
        <span aria-hidden="true" className="crosshair-mark absolute bottom-4 left-4" />
        <span aria-hidden="true" className="crosshair-mark absolute bottom-4 right-4" />

        <div className="space-y-4 max-w-xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-[11px] font-medium text-[var(--text-secondary)]">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)]" />
            <span>{briefing.date}</span>
          </div>

          <h2 className="text-3xl md:text-[42px] font-semibold tracking-[-0.035em] text-[var(--text-primary)] leading-[1.06]">
            {headline}
          </h2>

          <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-md">
            {activeThreads.length > 0
              ? `${unreadCount} unread across ${activeThreads.length} active conversations.`
              : briefing.digestSummary}
          </p>

          <div className="pt-1 flex flex-wrap items-center gap-3">
            <Link
              href="/inbox?view=focused"
              className="lusion-pill bg-[var(--accent-obsidian)] hover:bg-[var(--accent-obsidian-hover)] px-5 py-2.5 text-xs tracking-wide text-white shadow-[var(--shadow-subtle)] focus-ring"
            >
              <span>REVIEW FOCUSED</span>
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--accent-lime)]" />
            </Link>

            <Link
              href="/inbox?view=inbox"
              className="lusion-pill border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] hover:border-[var(--border-hover)] px-4 py-2.5 text-xs text-[var(--text-primary)] focus-ring"
            >
              Open Inbox
            </Link>
          </div>
        </div>

        {/* Interactive 3D Liquid Glass Orb */}
        <div className="hidden sm:flex items-center justify-center shrink-0 -my-5 pr-2">
          <Liquid3DOrb size={172} />
        </div>
      </section>

      {/* 2. Three Crisp Glass Metric Tiles */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3 md:gap-4">
        <Link
          href="/inbox?view=focused"
          className="glass-card rounded-2xl p-5 hover:-translate-y-0.5 hover:border-[var(--border-hover)] focus-ring transition-all"
        >
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--status-urgent)]" />
            <span className="text-xs font-medium text-[var(--text-secondary)]">Needs Attention</span>
          </div>
          <p className="mt-2.5 text-3xl font-semibold tracking-tight tabular-nums text-[var(--text-primary)]">
            {urgentCount}
          </p>
        </Link>

        <Link
          href="/inbox?view=inbox"
          className="glass-card rounded-2xl p-5 hover:-translate-y-0.5 hover:border-[var(--border-hover)] focus-ring transition-all"
        >
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--accent-primary)]" />
            <span className="text-xs font-medium text-[var(--text-secondary)]">Unread</span>
          </div>
          <p className="mt-2.5 text-3xl font-semibold tracking-tight tabular-nums text-[var(--text-primary)]">
            {unreadCount}
          </p>
        </Link>

        <Link
          href="/inbox?view=archived"
          className="glass-card rounded-2xl p-5 hover:-translate-y-0.5 hover:border-[var(--border-hover)] focus-ring transition-all"
        >
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--status-success)]" />
            <span className="text-xs font-medium text-[var(--text-secondary)]">Archived</span>
          </div>
          <p className="mt-2.5 text-3xl font-semibold tracking-tight tabular-nums text-[var(--text-primary)]">
            {handledCount}
          </p>
        </Link>
      </section>

      {/* 3. Clean 2-Column Glass Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <HighPriorityFeed threads={urgentThreads.length > 0 ? urgentThreads : activeThreads} />
        </div>
        <div className="lg:col-span-5">
          <WaitingOnRadar />
        </div>
      </div>

      {isSyncing && (
        <p className="text-center text-xs text-[var(--text-muted)]">
          Syncing latest threads in background...
        </p>
      )}
    </div>
  );
}
