"use client";

import React, { useState, useEffect } from "react";
import { RefreshCw, TrendingUp, Clock, CheckCircle2 } from "lucide-react";
import { ProductivityInsights } from "@/server/services/insights-service";

interface PieSlice {
  label: string;
  value: number;
  color: string;
}

function DonutPieChart({ slices, centerLabel, centerValue }: { slices: PieSlice[]; centerLabel: string; centerValue: string }) {
  const total = slices.reduce((acc, s) => acc + s.value, 0) || 1;
  const radius = 56;
  const circumference = 2 * Math.PI * radius;

  const segments = slices.reduce<Array<PieSlice & { dash: number; gap: number; offset: number; nextAcc: number }>>(
    (acc, slice) => {
      const prevAcc = acc.length > 0 ? acc[acc.length - 1].nextAcc : 0;
      const pct = slice.value / total;
      const dash = pct * circumference;
      const gap = circumference - dash;
      const offset = -prevAcc * circumference;
      acc.push({ ...slice, dash, gap, offset, nextAcc: prevAcc + pct });
      return acc;
    },
    []
  );

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
          <circle
            cx="70"
            cy="70"
            r={radius}
            fill="none"
            stroke="rgba(15,23,42,0.06)"
            strokeWidth="16"
          />
          {segments.map((slice) => (
            <circle
              key={slice.label}
              cx="70"
              cy="70"
              r={radius}
              fill="none"
              stroke={slice.color}
              strokeWidth="16"
              strokeDasharray={`${slice.dash} ${slice.gap}`}
              strokeDashoffset={slice.offset}
              strokeLinecap="round"
              className="transition-all duration-700"
            />
          ))}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            {centerValue}
          </span>
          <span className="text-[10px] text-[var(--text-muted)]">{centerLabel}</span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2.5">
        {slices.map((slice) => {
          const pct = Math.round((slice.value / total) * 100);
          return (
            <div key={slice.label} className="flex items-center justify-between text-xs">
              <div className="flex items-center space-x-2">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: slice.color }}
                />
                <span className="text-[var(--text-secondary)]">{slice.label}</span>
              </div>
              <span className="font-semibold text-[var(--text-primary)]">{pct}%</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ProductivityInsightsView() {
  const [data, setData] = useState<ProductivityInsights | null>(null);
  const [threadCounts, setThreadCounts] = useState({ urgent: 0, action: 0, archived: 0, other: 0 });
  const [isLoading, setIsLoading] = useState(true);

  const fetchInsights = async () => {
    setIsLoading(true);
    try {
      const [insightsRes, threadsRes] = await Promise.all([
        fetch("/api/ai/insights"),
        fetch("/api/gmail/threads"),
      ]);
      if (insightsRes.ok) {
        const json = await insightsRes.json();
        if (json.data) setData(json.data);
      }
      if (threadsRes.ok) {
        const tJson = await threadsRes.json();
        const threads = tJson.threads || [];
        let urgent = 0;
        let action = 0;
        let archived = 0;
        let other = 0;
        for (const t of threads) {
          if (t.isArchived) archived++;
          else if (t.priority === "urgent" || (t.urgencyScore ?? 0) >= 75) urgent++;
          else if (t.actionRequired || t.category === "action_required") action++;
          else other++;
        }
        setThreadCounts({ urgent, action, archived, other });
      }
    } catch (err) {
      console.warn("[ProductivityInsightsView] Error fetching:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchInsights();
  }, []);

  const totalThreads =
    threadCounts.urgent + threadCounts.action + threadCounts.archived + threadCounts.other;

  const pieSlices: PieSlice[] =
    totalThreads > 0
      ? [
          { label: "Urgent", value: threadCounts.urgent, color: "#FB7185" },
          { label: "Action Needed", value: threadCounts.action, color: "#FBBF24" },
          { label: "Archived", value: threadCounts.archived, color: "#34D399" },
          { label: "General", value: threadCounts.other, color: "#60A5FA" },
        ].filter((s) => s.value > 0)
      : [
          { label: "Urgent", value: 15, color: "#FB7185" },
          { label: "Action Needed", value: 25, color: "#FBBF24" },
          { label: "Handled", value: 42, color: "#34D399" },
          { label: "Updates", value: 18, color: "#60A5FA" },
        ];

  const focusScore = data?.focusScore ?? 92;
  const focusSlices: PieSlice[] = [
    { label: "Deep Focus", value: focusScore, color: "#818CF8" },
    { label: "Interruptions", value: Math.max(0, 100 - focusScore), color: "#E2E8F0" },
  ];

  const weekly = data?.weeklyVolumeTrends || [
    { day: "Mon", count: 18 },
    { day: "Tue", count: 32 },
    { day: "Wed", count: 28 },
    { day: "Thu", count: 42 },
    { day: "Fri", count: 24 },
    { day: "Sat", count: 6 },
    { day: "Sun", count: 8 },
  ];
  const maxWeekly = Math.max(10, ...weekly.map((w) => w.count));

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-6 animate-enter w-full overflow-y-auto custom-scrollbar">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
            Mailbox Insights
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Visual breakdown of your inbox balance, response pace, and weekly flow.
          </p>
        </div>

        <button
          onClick={fetchInsights}
          disabled={isLoading}
          className="inline-flex items-center space-x-1.5 rounded-full glass-panel px-4 py-2 text-xs font-medium hover:bg-[var(--bg-surface-hover)] cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin text-[var(--accent-primary)]" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* 3 Clean Metric Tiles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card rounded-3xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Time Saved</span>
            <Clock className="h-4 w-4 text-[var(--accent-primary)]" />
          </div>
          <p className="text-3xl font-semibold tracking-tight">
            {data?.hoursSavedThisWeek || 4.2} <span className="text-sm font-normal text-[var(--text-muted)]">hrs</span>
          </p>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Avg Reply Pace</span>
            <TrendingUp className="h-4 w-4 text-[var(--status-success)]" />
          </div>
          <p className="text-3xl font-semibold tracking-tight">
            {data?.avgVipResponseMinutes || 18} <span className="text-sm font-normal text-[var(--text-muted)]">min</span>
          </p>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
            <span>Focus Score</span>
            <CheckCircle2 className="h-4 w-4 text-[var(--status-ai)]" />
          </div>
          <p className="text-3xl font-semibold tracking-tight">
            {focusScore} <span className="text-sm font-normal text-[var(--text-muted)]">/ 100</span>
          </p>
        </div>
      </div>

      {/* Pie & Donut Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card rounded-3xl p-6 space-y-5">
          <div>
            <h3 className="text-sm font-semibold">Inbox Distribution</h3>
            <p className="text-xs text-[var(--text-secondary)]">Share of messages by status</p>
          </div>
          <DonutPieChart
            slices={pieSlices}
            centerValue={String(totalThreads || 100)}
            centerLabel={totalThreads > 0 ? "Threads" : "Sample"}
          />
        </div>

        <div className="glass-card rounded-3xl p-6 space-y-5">
          <div>
            <h3 className="text-sm font-semibold">Focus Continuity</h3>
            <p className="text-xs text-[var(--text-secondary)]">Uninterrupted work vs interruptions</p>
          </div>
          <DonutPieChart
            slices={focusSlices}
            centerValue={`${focusScore}%`}
            centerLabel="Focused"
          />
        </div>
      </div>

      {/* Weekly Rhythm Bar Chart */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div>
          <h3 className="text-sm font-semibold">7-Day Volume</h3>
          <p className="text-xs text-[var(--text-secondary)]">Daily incoming message cadence</p>
        </div>

        <div className="grid grid-cols-7 gap-3 pt-3 items-end h-40">
          {weekly.map((item) => (
            <div key={item.day} className="flex flex-col items-center space-y-2 h-full justify-end">
              <span className="text-[11px] font-medium text-[var(--text-muted)]">{item.count}</span>
              <div
                className="w-full max-w-[38px] rounded-xl bg-[var(--accent-primary)]/80 hover:bg-[var(--accent-primary)] transition-all"
                style={{ height: `${Math.max(14, (item.count / maxWeekly) * 85)}%` }}
              />
              <span className="text-[11px] font-medium text-[var(--text-secondary)]">{item.day}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
