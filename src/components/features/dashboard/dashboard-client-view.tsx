"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { EmailThread } from "@/types/email";
import { ExecutiveBriefing } from "@/types/ai";
import { HighPriorityFeed } from "./high-priority-feed";
import { NetworkAwareLoader } from "@/components/ui/network-aware-loader";
import { getCachedThreads, setCachedThreads } from "@/lib/client-cache";
import { RefreshCw } from "lucide-react";

const WaitingOnRadar = dynamic(
  () => import("./waiting-on-radar").then((m) => m.WaitingOnRadar),
  {
    ssr: false,
    loading: () => <div className="rounded-2xl border border-[var(--border-subtle)] bg-white/75 p-6 h-48 skeleton-shimmer" />,
  }
);

const LusionHeroStage = dynamic(
  () => import("@/components/ui/lusion-hero-stage").then((m) => m.LusionHeroStage),
  {
    ssr: false,
    loading: () => <div className="h-full w-full bg-[#0B0D0C]" />,
  }
);

interface DashboardClientViewProps {
  initialBriefing: ExecutiveBriefing;
}

export function DashboardClientView({ initialBriefing }: DashboardClientViewProps) {
  const [threads, setThreads] = useState<EmailThread[]>([]);
  const [briefing, setBriefing] = useState<ExecutiveBriefing>(initialBriefing);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isScoring, setIsScoring] = useState(false);
  const [scoreNotice, setScoreNotice] = useState<string | null>(null);

  const fetchLatest = React.useCallback(async () => {
    try {
      const [threadsRes, briefingRes] = await Promise.all([
        fetch("/api/gmail/threads"),
        fetch("/api/ai/briefing"),
      ]);
      if (threadsRes.ok) {
        const data = await threadsRes.json();
        setIsSyncing(!!data.isSyncing);
        if (data.threads) {
          setThreads(data.threads);
          setCachedThreads(data.threads);
        }
      }
      if (briefingRes.ok) {
        const bData = await briefingRes.json();
        if (bData.briefing) setBriefing(bData.briefing);
      }
    } catch (err) {
      console.error("[Dashboard] Error loading data:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    const init = async () => {
      const cached = getCachedThreads();
      if (cached && cached.length > 0 && !ignore) {
        setThreads(cached);
        setIsLoading(false);
      }
      await fetchLatest();
    };

    void init();

    const handleRefresh = () => {
      void fetchLatest();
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
            void fetchLatest();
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
  }, [fetchLatest]);

  const handleScoreUnread = async () => {
    const unscored = threads
      .filter((t) => !t.isArchived && t.isUnread && !t.analyzedAt)
      .slice(0, 6);
    if (unscored.length === 0) {
      setScoreNotice("All recent unread threads are already scored.");
      return;
    }

    setIsScoring(true);
    setScoreNotice(`Scoring ${unscored.length} unread thread(s)...`);
    let done = 0;

    for (const thread of unscored) {
      try {
        const res = await fetch("/api/ai/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ threadId: thread.id, force: false }),
        });
        if (res.ok) done++;
      } catch {
        // continue remaining
      }
    }

    await fetchLatest();
    setIsScoring(false);
    setScoreNotice(`Scored ${done} thread(s). Priority feed updated.`);
  };

  if (isLoading && threads.length === 0) {
    return (
      <NetworkAwareLoader
        title="Preparing your command deck..."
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
  const unreadThreads = activeThreads.filter((t) => t.isUnread);
  const unscoredUnreadCount = unreadThreads.filter((t) => !t.analyzedAt).length;
  const urgentCount = urgentThreads.length;
  const unreadCount = unreadThreads.length;
  const handledCount = threads.filter((t) => t.isArchived).length;
  const analyzedRatio =
    activeThreads.length > 0
      ? Math.round((activeThreads.filter((t) => Boolean(t.analyzedAt)).length / activeThreads.length) * 100)
      : 0;

  const headline =
    activeThreads.length === 0
      ? "Syncing your inbox."
      : urgentCount > 0
      ? `${urgentCount} ${urgentCount === 1 ? "message needs" : "messages need"} your reply.`
      : unreadCount > 0
      ? `${unreadCount} unread. Zero flagged urgent.`
      : "Inbox zero. Everything is clear.";

  const subline =
    activeThreads.length === 0
      ? briefing.digestSummary
      : unscoredUnreadCount > 0 && urgentCount === 0
      ? `${unscoredUnreadCount} unread threads are unscored across ${activeThreads.length} active conversations.`
      : `${activeThreads.length} active conversations · ${analyzedRatio}% scored.`;

  const feedThreads = urgentCount > 0 ? urgentThreads : unreadThreads.length > 0 ? unreadThreads : activeThreads;
  const feedTitle = urgentCount > 0 ? "Priority Attention" : "Latest Unread";

  return (
    <div className="p-5 md:p-8 space-y-6 max-w-6xl mx-auto animate-enter">
      {/* 1. Full-Contrast Obsidian Lusion 3D Command Deck */}
      <section className="relative rounded-[28px] overflow-hidden bg-[#0B0D0C] text-white min-h-[270px] flex items-center shadow-[0_24px_60px_-20px_rgba(10,11,14,0.42)] border border-white/10">
        {/* Live Interactive Three.js WebGL Sculptures */}
        <div className="absolute inset-0 left-[22%] opacity-90 pointer-events-auto">
          <LusionHeroStage variant="split" showHint={false} className="h-full w-full rounded-none" />
        </div>

        {/* Clean Directional Scrim so Headline Has Razor-Sharp Contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B0D0C] via-[#0B0D0C]/88 to-transparent"
        />

        {/* True Corner Registration Crosshairs (+) */}
        <span aria-hidden="true" className="absolute top-4 left-4 text-[11px] font-mono text-white/35 select-none">+</span>
        <span aria-hidden="true" className="absolute top-4 right-4 text-[11px] font-mono text-white/35 select-none">+</span>
        <span aria-hidden="true" className="absolute bottom-4 left-4 text-[11px] font-mono text-white/35 select-none">+</span>
        <span aria-hidden="true" className="absolute bottom-4 right-4 text-[11px] font-mono text-white/35 select-none">+</span>

        <div className="relative z-10 p-8 md:p-11 max-w-2xl space-y-5 pointer-events-none">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3 py-1 text-[11px] font-mono uppercase tracking-[0.14em] text-white/80 backdrop-blur-md">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#B6F527]" />
            <span>{briefing.date}</span>
            <span className="text-white/35">·</span>
            <span>{activeThreads.length} Synced</span>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-[46px] font-semibold tracking-[-0.04em] leading-[1.04] text-white">
            {headline}
          </h2>

          <p className="text-sm text-white/65 leading-relaxed max-w-lg">
            {subline}
          </p>

          <div className="pt-1 flex flex-wrap items-center gap-3 pointer-events-auto">
            <Link
              href={urgentCount > 0 ? "/inbox?view=focused" : "/inbox?view=inbox"}
              className="lusion-pill bg-white hover:bg-[#B6F527] text-[#0A0B0E] px-5 py-2.5 text-xs tracking-wide transition-colors focus-ring"
            >
              <span>{urgentCount > 0 ? "REVIEW FOCUSED" : "OPEN INBOX"}</span>
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#0A0B0E]" />
            </Link>

            {unscoredUnreadCount > 0 && (
              <button
                onClick={handleScoreUnread}
                disabled={isScoring}
                className="lusion-pill border border-white/20 bg-white/10 hover:bg-white/18 text-white px-5 py-2.5 text-xs tracking-wide backdrop-blur-md cursor-pointer disabled:opacity-60 focus-ring"
              >
                {isScoring && <RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                <span>{isScoring ? "SCORING..." : "SCORE TOP UNREAD"}</span>
              </button>
            )}
          </div>

          {scoreNotice && (
            <p className="text-[11px] font-mono text-[#B6F527]">{scoreNotice}</p>
          )}
        </div>
      </section>

      {/* 2. Architectural Metric Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          href="/inbox?view=focused"
          className="group rounded-2xl border border-[var(--border-subtle)] bg-white/85 backdrop-blur-md p-5 hover:border-[#0A0B0E]/30 hover:-translate-y-0.5 transition-all shadow-[var(--shadow-subtle)] focus-ring"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--text-muted)]">
              Needs Attention
            </span>
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--status-urgent)]" />
          </div>
          <p className="mt-3 text-4xl font-semibold tracking-[-0.03em] tabular-nums text-[var(--text-primary)]">
            {urgentCount}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            {urgentCount === 0 ? "No urgent flags yet" : "High-urgency threads"}
          </p>
        </Link>

        <Link
          href="/inbox?view=inbox"
          className="group rounded-2xl border border-[var(--border-subtle)] bg-white/85 backdrop-blur-md p-5 hover:border-[#0A0B0E]/30 hover:-translate-y-0.5 transition-all shadow-[var(--shadow-subtle)] focus-ring"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--text-muted)]">
              Unread
            </span>
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--accent-primary)]" />
          </div>
          <p className="mt-3 text-4xl font-semibold tracking-[-0.03em] tabular-nums text-[var(--text-primary)]">
            {unreadCount}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            of {activeThreads.length} active conversations
          </p>
        </Link>

        <Link
          href="/inbox?view=archived"
          className="group rounded-2xl border border-[var(--border-subtle)] bg-white/85 backdrop-blur-md p-5 hover:border-[#0A0B0E]/30 hover:-translate-y-0.5 transition-all shadow-[var(--shadow-subtle)] focus-ring"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-[0.12em] text-[var(--text-muted)]">
              Archived
            </span>
            <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#10B981]" />
          </div>
          <p className="mt-3 text-4xl font-semibold tracking-[-0.03em] tabular-nums text-[var(--text-primary)]">
            {handledCount}
          </p>
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            {analyzedRatio}% inbox triaged
          </p>
        </Link>
      </section>

      {/* 3. Clean 2-Column Workspace Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <HighPriorityFeed
            threads={feedThreads}
            title={feedTitle}
            emptyMessage="All caught up — nothing unread."
          />
        </div>
        <div className="lg:col-span-5">
          <WaitingOnRadar />
        </div>
      </div>

      {isSyncing && (
        <p className="text-center text-xs font-mono text-[var(--text-muted)]">
          Syncing latest threads in background...
        </p>
      )}
    </div>
  );
}
