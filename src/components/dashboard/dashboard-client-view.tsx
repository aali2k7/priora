"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { EmailThread } from "@/types/email";
import { ExecutiveBriefing } from "@/types/ai";
import { BriefingBanner } from "./briefing-banner";
import { HighPriorityFeed } from "./high-priority-feed";
import { WaitingOnRadar } from "./waiting-on-radar";
import {
  RefreshCw,
  Zap,
  Mail,
  Sparkles,
  CheckCircle2,
  ArrowUpRight,
} from "lucide-react";
import { getCachedThreads, setCachedThreads } from "@/lib/client-cache";

interface DashboardClientViewProps {
  initialBriefing: ExecutiveBriefing;
}

export function DashboardClientView({ initialBriefing }: DashboardClientViewProps) {
  const [threads, setThreads] = useState<EmailThread[]>([]);
  const [briefing, setBriefing] = useState<ExecutiveBriefing>(initialBriefing);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Restore cached threads immediately on mount
  useEffect(() => {
    const cached = getCachedThreads();
    if (cached && cached.length > 0) {
      setThreads(cached);
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    async function loadData() {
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

    loadData();

    const handleRefresh = () => {
      loadData();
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
            loadData();
          }
        } catch {
          // ignore heartbeat
        }
      };
    } catch (sseErr) {
      console.warn("[Dashboard] SSE connection warning:", sseErr);
    }

    return () => {
      ignore = true;
      window.removeEventListener("priora-email-synced", handleRefresh);
      window.removeEventListener("priora-email-sent", handleRefresh);
      if (eventSource) {
        eventSource.close();
      }
    };
  }, []);

  // One-time sync check if threads list is empty and initial sync is running
  useEffect(() => {
    if (!isSyncing || threads.length > 0) return;

    let ignore = false;
    const timerId = setTimeout(async () => {
      try {
        const res = await fetch("/api/gmail/threads");
        if (res.ok && !ignore) {
          const data = await res.json();
          setIsSyncing(!!data.isSyncing);
          if (data.threads && data.threads.length > 0) {
            setThreads(data.threads);
            setCachedThreads(data.threads);
          }
        }
      } catch (err) {
        console.error("[Dashboard] Error checking initial sync:", err);
      }
    }, 4500);

    return () => {
      ignore = true;
      clearTimeout(timerId);
    };
  }, [isSyncing, threads.length]);

  const handleSyncAndAnalyze = async () => {
    setIsAnalyzing(true);
    try {
      await fetch("/api/gmail/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force: true }),
      });
      window.dispatchEvent(new CustomEvent("priora-email-synced"));
    } catch (err) {
      console.error("[Dashboard] Sync trigger error:", err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (isLoading && threads.length === 0) {
    return (
      <div className="flex h-72 flex-col items-center justify-center p-8 text-center">
        <div className="flex flex-col items-center space-y-3 max-w-sm">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]">
            <RefreshCw className="h-5 w-5 animate-spin" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Loading Executive Command Center
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Syncing threads and AI priority signals...
            </p>
          </div>
        </div>
      </div>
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
  const analyzedCount = activeThreads.filter((t) => Boolean(t.analyzedAt)).length;

  const dynamicBriefing: ExecutiveBriefing = {
    ...briefing,
    digestSummary:
      activeThreads.length > 0
        ? urgentCount > 0
          ? `You have ${urgentCount} urgent priority ${urgentCount === 1 ? "item" : "items"} across ${activeThreads.length} active conversations.`
          : `All ${activeThreads.length} active conversations are under control with zero critical blockers.`
        : briefing.digestSummary,
    urgentItemCount: urgentCount,
    waitingOnCount: unreadCount,
  };

  return (
    <div className="p-5 md:p-7 space-y-5 max-w-6xl mx-auto">
      {/* 1. Executive KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Link
          href="/inbox?view=focused"
          className="group rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 hover:border-[var(--border-hover)] transition-all shadow-xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Urgent Focus
            </span>
            <Zap className="h-4 w-4 text-[var(--status-urgent)]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              {urgentCount}
            </span>
            <span className="inline-flex items-center text-[11px] font-medium text-[var(--accent-primary)] group-hover:translate-x-0.5 transition-transform">
              Triage <ArrowUpRight className="h-3 w-3 ml-0.5" />
            </span>
          </div>
        </Link>

        <Link
          href="/inbox?view=inbox"
          className="group rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 hover:border-[var(--border-hover)] transition-all shadow-xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Unread Threads
            </span>
            <Mail className="h-4 w-4 text-[var(--accent-primary)]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              {unreadCount}
            </span>
            <span className="text-[11px] text-[var(--text-secondary)]">
              of {activeThreads.length} active
            </span>
          </div>
        </Link>

        <Link
          href="/insights"
          className="group rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 hover:border-[var(--border-hover)] transition-all shadow-xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              AI Triaged
            </span>
            <Sparkles className="h-4 w-4 text-[var(--status-ai)]" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              {analyzedCount}
            </span>
            <span className="text-[11px] text-[var(--status-success)] font-medium">
              {activeThreads.length > 0
                ? `${Math.round((analyzedCount / activeThreads.length) * 100)}% scored`
                : "Ready"}
            </span>
          </div>
        </Link>

        <button
          onClick={handleSyncAndAnalyze}
          disabled={isSyncing || isAnalyzing}
          className="text-left rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 hover:border-[var(--accent-primary-border)] hover:bg-[var(--bg-surface-hover)] transition-all shadow-xs cursor-pointer disabled:opacity-70"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Gmail Agent
            </span>
            {isSyncing || isAnalyzing ? (
              <RefreshCw className="h-4 w-4 animate-spin text-[var(--accent-primary)]" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-[var(--status-success)]" />
            )}
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-sm font-semibold text-[var(--text-primary)]">
              {isSyncing || isAnalyzing ? "Syncing..." : "Connected"}
            </span>
            <span className="text-[11px] font-medium text-[var(--accent-primary)]">
              Sync Now
            </span>
          </div>
        </button>
      </div>

      {/* 2. Executive Briefing Banner */}
      <BriefingBanner briefing={dynamicBriefing} />

      {/* 3. Two-Column Command Center: Priority Feed + Waiting-On Radar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7">
          <HighPriorityFeed threads={urgentThreads.length > 0 ? urgentThreads : activeThreads} />
        </div>
        <div className="lg:col-span-5">
          <WaitingOnRadar />
        </div>
      </div>
    </div>
  );
}
