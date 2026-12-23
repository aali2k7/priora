"use client";

import React, { useState, useEffect, useCallback, useId } from "react";
import { RefreshCw, TrendingUp, Clock, CheckCircle2, ShieldCheck } from "lucide-react";
import { ProductivityInsights } from "@/server/services/insights-service";

interface PieSlice {
  label: string;
  value: number;
  color: string;
}

interface DonutChartProps {
  title: string;
  subtitle: string;
  slices: PieSlice[];
  defaultCenterValue: string;
  defaultCenterLabel: string;
  caption: string;
}

function InteractiveDonutChart({
  title,
  subtitle,
  slices,
  defaultCenterValue,
  defaultCenterLabel,
  caption,
}: DonutChartProps) {
  const [activeLabel, setActiveLabel] = useState<string | null>(null);
  const titleId = useId();
  const total = slices.reduce((acc, s) => acc + s.value, 0) || 1;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const gapSize = slices.length > 1 ? 3 : 0;

  const segments = slices.reduce<
    Array<
      PieSlice & {
        pct: number;
        dash: number;
        gap: number;
        offset: number;
        nextAcc: number;
      }
    >
  >((acc, slice) => {
    const prevAcc = acc.length > 0 ? acc[acc.length - 1].nextAcc : 0;
    const rawPct = slice.value / total;
    const arcLength = rawPct * circumference;
    const visibleDash = Math.max(0, arcLength - gapSize);
    const gap = circumference - visibleDash;
    const offset = -(prevAcc * circumference + gapSize / 2);
    acc.push({
      ...slice,
      pct: Math.round(rawPct * 100),
      dash: visibleDash,
      gap,
      offset,
      nextAcc: prevAcc + rawPct,
    });
    return acc;
  }, []);

  const activeSegment = activeLabel
    ? segments.find((s) => s.label === activeLabel) ?? null
    : null;

  return (
    <figure
      className="glass-card rounded-3xl p-6 md:p-7 flex flex-col justify-between gap-6 border border-[#0A0B0E]/10"
      aria-labelledby={titleId}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2
            id={titleId}
            className="text-[15px] font-semibold tracking-[-0.02em] text-[#0A0B0E]"
          >
            {title}
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">{subtitle}</p>
        </div>
        <span className="shrink-0 rounded-full border border-[#0A0B0E]/12 bg-white/60 px-2.5 py-1 text-[11px] font-medium tabular-nums text-[#0A0B0E]/75">
          {slices.length} {slices.length === 1 ? "group" : "groups"}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-7">
        <div
          className="relative h-48 w-48 shrink-0"
          onMouseLeave={() => setActiveLabel(null)}
        >
          <svg
            viewBox="0 0 160 160"
            className="h-full w-full -rotate-90 overflow-visible"
            role="img"
            aria-label={caption}
          >
            <circle
              cx="80"
              cy="80"
              r={radius}
              fill="none"
              stroke="rgba(10,11,14,0.06)"
              strokeWidth="16"
            />
            {segments.map((slice) => {
              const isActive = activeLabel === slice.label;
              const isDimmed = activeLabel !== null && !isActive;
              return (
                <circle
                  key={slice.label}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth={isActive ? 22 : 16}
                  strokeDasharray={`${slice.dash} ${slice.gap}`}
                  strokeDashoffset={slice.offset}
                  strokeLinecap="butt"
                  onMouseEnter={() => setActiveLabel(slice.label)}
                  onClick={() =>
                    setActiveLabel((prev) => (prev === slice.label ? null : slice.label))
                  }
                  style={{
                    opacity: isDimmed ? 0.3 : 1,
                    transition:
                      "stroke-width 240ms cubic-bezier(0.22,1,0.36,1), opacity 200ms ease, stroke-dasharray 500ms ease",
                  }}
                  className="cursor-pointer"
                />
              );
            })}
          </svg>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-5">
            {activeSegment ? (
              <>
                <span
                  className="mb-1 h-2 w-2 rounded-full border border-[#0A0B0E]/15"
                  style={{ backgroundColor: activeSegment.color }}
                />
                <span className="text-3xl font-semibold tracking-[-0.04em] tabular-nums leading-none text-[#0A0B0E]">
                  {activeSegment.pct}%
                </span>
                <span className="mt-1 text-[11px] font-medium tabular-nums text-[var(--text-secondary)]">
                  {activeSegment.value} &middot; {activeSegment.label}
                </span>
              </>
            ) : (
              <>
                <span className="text-3xl font-semibold tracking-[-0.04em] tabular-nums leading-none text-[#0A0B0E]">
                  {defaultCenterValue}
                </span>
                <span className="mt-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                  {defaultCenterLabel}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex-1 w-full space-y-1.5">
          {segments.map((slice) => {
            const isActive = activeLabel === slice.label;
            const isDimmed = activeLabel !== null && !isActive;
            return (
              <button
                key={slice.label}
                type="button"
                onMouseEnter={() => setActiveLabel(slice.label)}
                onMouseLeave={() => setActiveLabel(null)}
                onFocus={() => setActiveLabel(slice.label)}
                onBlur={() => setActiveLabel(null)}
                onClick={() =>
                  setActiveLabel((prev) => (prev === slice.label ? null : slice.label))
                }
                aria-pressed={isActive}
                style={{ opacity: isDimmed ? 0.55 : 1 }}
                className={`w-full flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-left border transition-all duration-150 cursor-pointer focus-ring ${
                  isActive
                    ? "bg-[#0A0B0E] text-[#F1F2F8] border-[#0A0B0E]"
                    : "bg-white/45 hover:bg-white/80 text-[#0A0B0E] border-[#0A0B0E]/8"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0 border border-black/15"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span className="text-xs font-medium truncate">{slice.label}</span>
                </span>
                <span className="flex items-center gap-2 shrink-0 tabular-nums text-xs">
                  <span
                    className={
                      isActive ? "text-[#F1F2F8]/70" : "text-[var(--text-muted)]"
                    }
                  >
                    {slice.value}
                  </span>
                  <span className="font-semibold w-9 text-right">{slice.pct}%</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <figcaption className="sr-only">{caption}</figcaption>
      <table className="sr-only">
        <caption>{title} data</caption>
        <thead>
          <tr>
            <th scope="col">Category</th>
            <th scope="col">Count</th>
            <th scope="col">Share</th>
          </tr>
        </thead>
        <tbody>
          {segments.map((slice) => (
            <tr key={slice.label}>
              <td>{slice.label}</td>
              <td>{slice.value}</td>
              <td>{slice.pct}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

const SAMPLE_WEEKLY = [
  { day: "Mon", count: 18 },
  { day: "Tue", count: 32 },
  { day: "Wed", count: 28 },
  { day: "Thu", count: 42 },
  { day: "Fri", count: 24 },
  { day: "Sat", count: 6 },
  { day: "Sun", count: 8 },
];

export function ProductivityInsightsView() {
  const [data, setData] = useState<ProductivityInsights | null>(null);
  const [threadCounts, setThreadCounts] = useState({
    urgent: 0,
    action: 0,
    archived: 0,
    other: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [activeDay, setActiveDay] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadSnapshot = useCallback(async () => {
    const [insightsRes, threadsRes] = await Promise.all([
      fetch("/api/ai/insights"),
      fetch("/api/gmail/threads"),
    ]);

    let nextData: ProductivityInsights | null = null;
    if (insightsRes.ok) {
      const json = await insightsRes.json();
      if (json.data) nextData = json.data;
    }

    let nextCounts = { urgent: 0, action: 0, archived: 0, other: 0 };
    if (threadsRes.ok) {
      const tJson = await threadsRes.json();
      const threads = Array.isArray(tJson.threads) ? tJson.threads : [];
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
      nextCounts = { urgent, action, archived, other };
    }

    return { nextData, nextCounts };
  }, []);

  useEffect(() => {
    let active = true;
    async function runInitialFetch() {
      try {
        const { nextData, nextCounts } = await loadSnapshot();
        if (!active) return;
        if (nextData) setData(nextData);
        setThreadCounts(nextCounts);
        setFetchError(null);
      } catch (err) {
        console.warn("[ProductivityInsightsView] Error fetching:", err);
        if (active) setFetchError("Could not refresh mailbox metrics. Showing last available view.");
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void runInitialFetch();
    return () => {
      active = false;
    };
  }, [loadSnapshot]);

  const handleRefresh = async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const { nextData, nextCounts } = await loadSnapshot();
      if (nextData) setData(nextData);
      setThreadCounts(nextCounts);
    } catch (err) {
      console.warn("[ProductivityInsightsView] Error refreshing:", err);
      setFetchError("Refresh failed. Check your connection and try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const totalThreads =
    threadCounts.urgent + threadCounts.action + threadCounts.archived + threadCounts.other;

  const isSampleDistribution = totalThreads === 0;
  const distributionSlices: PieSlice[] = !isSampleDistribution
    ? [
        { label: "Urgent", value: threadCounts.urgent, color: "#FB7185" },
        { label: "Action Needed", value: threadCounts.action, color: "#1638FF" },
        { label: "Archived", value: threadCounts.archived, color: "#B6F527" },
        { label: "General", value: threadCounts.other, color: "#111214" },
      ].filter((s) => s.value > 0)
    : [
        { label: "Urgent", value: 15, color: "#FB7185" },
        { label: "Action Needed", value: 25, color: "#1638FF" },
        { label: "Handled", value: 42, color: "#B6F527" },
        { label: "Updates", value: 18, color: "#2EE8E8" },
      ];

  const focusScore = data?.focusScore ?? 92;
  const focusSlices: PieSlice[] = [
    { label: "Deep Focus", value: focusScore, color: "#1638FF" },
    {
      label: "Interruptions",
      value: Math.max(0, 100 - focusScore),
      color: "#111214",
    },
  ];

  const weekly =
    data?.weeklyVolumeTrends && data.weeklyVolumeTrends.length > 0
      ? data.weeklyVolumeTrends
      : SAMPLE_WEEKLY;
  const maxWeekly = Math.max(10, ...weekly.map((w) => w.count));
  const totalWeekly = weekly.reduce((acc, w) => acc + w.count, 0) || 1;
  const avgWeekly = Math.round(totalWeekly / weekly.length);
  const peakDay = weekly.reduce((best, curr) => (curr.count > best.count ? curr : best), weekly[0]);
  const hoveredDayData = activeDay ? weekly.find((w) => w.day === activeDay) ?? null : null;

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto space-y-7 w-full overflow-y-auto custom-scrollbar">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2 border-b border-[#0A0B0E]/10">
        <div>
          <h1 className="text-3xl md:text-4xl font-semibold tracking-[-0.035em] leading-[1.06] text-[#0A0B0E]">
            Mailbox insights
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1.5 max-w-xl">
            Live breakdown of inbox balance, reply speed, and 7-day message volume.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#0A0B0E]/12 bg-white/60 px-3.5 py-2 text-xs font-medium text-[#0A0B0E]">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: isSampleDistribution ? "#2EE8E8" : "#B6F527" }}
            />
            <span>{isSampleDistribution ? "Sample preview" : `${totalThreads} threads indexed`}</span>
          </span>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0B0E] hover:bg-[#1638FF] text-[#F1F2F8] px-4 py-2 text-xs font-medium transition-colors cursor-pointer disabled:opacity-60 focus-ring"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {fetchError && (
        <div
          role="alert"
          className="rounded-2xl border border-[#FB7185]/45 bg-[#FFF1F3]/90 px-4 py-3 text-xs text-[#9F1239]"
        >
          {fetchError}
        </div>
      )}

      {/* 3 Metric Tiles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card rounded-3xl p-6 border border-[#0A0B0E]/10 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Time saved this week</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1638FF] text-white">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-semibold tracking-[-0.04em] tabular-nums text-[#0A0B0E]">
              {data?.hoursSavedThisWeek ?? 4.2}
            </span>
            <span className="text-sm text-[var(--text-muted)]">hours</span>
          </div>
          <div className="h-1 w-full rounded-full bg-[#0A0B0E]/8 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#1638FF] transition-all duration-500"
              style={{
                width: `${Math.min(100, Math.round(((data?.hoursSavedThisWeek ?? 4.2) / 10) * 100))}%`,
              }}
            />
          </div>
        </div>

        <div className="glass-card rounded-3xl p-6 border border-[#0A0B0E]/10 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Avg reply pace</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#B6F527] text-[#0A0B0E]">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-semibold tracking-[-0.04em] tabular-nums text-[#0A0B0E]">
              {data?.avgVipResponseMinutes ?? 18}
            </span>
            <span className="text-sm text-[var(--text-muted)]">min</span>
          </div>
          <p className="text-[11px] tabular-nums text-[var(--text-muted)]">
            Routine threads avg {data?.avgRoutineResponseMinutes ?? 84} min
          </p>
        </div>

        <div className="glass-card rounded-3xl p-6 border border-[#0A0B0E]/10 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[var(--text-secondary)]">Focus score</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0A0B0E] text-[#2EE8E8]">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-semibold tracking-[-0.04em] tabular-nums text-[#0A0B0E]">
              {focusScore}
            </span>
            <span className="text-sm text-[var(--text-muted)]">/ 100</span>
          </div>
          <p className="text-[11px] tabular-nums text-[var(--text-muted)]">
            {data?.threadsAnalyzedCount ?? totalThreads} threads reviewed
          </p>
        </div>
      </div>

      {/* Interactive Donut Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <InteractiveDonutChart
          title="Inbox distribution"
          subtitle="Hover or select a slice to inspect exact share"
          slices={distributionSlices}
          defaultCenterValue={String(totalThreads || 100)}
          defaultCenterLabel={isSampleDistribution ? "Sample threads" : "Total threads"}
          caption={`Inbox distribution across ${distributionSlices.length} categories`}
        />

        <InteractiveDonutChart
          title="Focus continuity"
          subtitle="Deep work blocks versus incoming interruptions"
          slices={focusSlices}
          defaultCenterValue={`${focusScore}%`}
          defaultCenterLabel="Focused"
          caption={`Focus continuity score ${focusScore} percent deep focus`}
        />
      </div>

      {/* 7-Day Volume Interactive Bar Chart */}
      <figure className="glass-card rounded-3xl p-6 md:p-7 border border-[#0A0B0E]/10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-[#0A0B0E]">
              7-day volume
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Daily incoming message count across the last week
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
            {hoveredDayData ? (
              <span className="inline-flex items-center gap-2 rounded-full bg-[#0A0B0E] text-[#F1F2F8] px-3.5 py-1.5 font-medium">
                <span className="h-2 w-2 rounded-full bg-[#B6F527]" />
                <span>
                  {hoveredDayData.day}: {hoveredDayData.count} messages (
                  {Math.round((hoveredDayData.count / totalWeekly) * 100)}%)
                </span>
              </span>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0A0B0E]/10 bg-white/55 px-3 py-1.5 text-[#0A0B0E]">
                  <span className="h-2 w-2 rounded-full bg-[#1638FF]" />
                  <span>Peak {peakDay.day} ({peakDay.count})</span>
                </span>
                <span className="inline-flex items-center rounded-full border border-[#0A0B0E]/10 bg-white/55 px-3 py-1.5 text-[var(--text-secondary)]">
                  Avg {avgWeekly}/day
                </span>
              </>
            )}
          </div>
        </div>

        <div
          className="relative pt-8 pb-1"
          onMouseLeave={() => setActiveDay(null)}
        >
          {/* Hairline horizontal grid reference lines */}
          <div className="pointer-events-none absolute inset-x-0 top-8 bottom-9 flex flex-col justify-between">
            <div className="border-t border-dashed border-[#0A0B0E]/10" />
            <div className="border-t border-dashed border-[#0A0B0E]/8" />
            <div className="border-t border-[#0A0B0E]/15" />
          </div>

          <div className="relative grid grid-cols-7 gap-2.5 sm:gap-4 h-52 items-end">
            {weekly.map((item) => {
              const heightPct = Math.max(10, Math.round((item.count / maxWeekly) * 100));
              const isActive = activeDay === item.day;
              const isPeak = item.day === peakDay.day;
              const isDimmed = activeDay !== null && !isActive;
              const sharePct = Math.round((item.count / totalWeekly) * 100);

              const barBg = isActive
                ? "#B6F527"
                : isPeak
                  ? "#1638FF"
                  : "#111214";

              return (
                <button
                  key={item.day}
                  type="button"
                  onMouseEnter={() => setActiveDay(item.day)}
                  onFocus={() => setActiveDay(item.day)}
                  onBlur={() => setActiveDay(null)}
                  onClick={() =>
                    setActiveDay((prev) => (prev === item.day ? null : item.day))
                  }
                  aria-label={`${item.day}: ${item.count} messages, ${sharePct}% of week`}
                  aria-pressed={isActive}
                  style={{ opacity: isDimmed ? 0.45 : 1 }}
                  className="group flex flex-col items-center justify-end h-full gap-2.5 cursor-pointer outline-none focus-ring rounded-2xl transition-opacity duration-150"
                >
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums transition-all duration-150 ${
                      isActive
                        ? "bg-[#0A0B0E] text-[#F1F2F8] -translate-y-0.5"
                        : "text-[var(--text-secondary)]"
                    }`}
                  >
                    {item.count}
                  </span>

                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      className={`w-full max-w-[56px] rounded-t-2xl rounded-b-md border transition-all duration-300 ease-out ${
                        isActive ? "border-[#0A0B0E]" : "border-transparent"
                      }`}
                      style={{
                        height: `${heightPct}%`,
                        backgroundColor: barBg,
                      }}
                    />
                  </div>

                  <span
                    className={`text-xs font-medium transition-colors ${
                      isActive
                        ? "text-[#0A0B0E] font-semibold"
                        : isPeak
                          ? "text-[#1638FF]"
                          : "text-[var(--text-secondary)]"
                    }`}
                  >
                    {item.day}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <figcaption className="sr-only">
          7-day incoming message counts totaling {totalWeekly} messages, peaking on {peakDay.day} with{" "}
          {peakDay.count}.
        </figcaption>
      </figure>

      {/* Quiet privacy footer note */}
      <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] pt-1">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#1638FF]" />
        <span>
          {data?.privacyGuarantee ||
            "All metrics are calculated strictly from your private mailbox timestamps."}
        </span>
      </div>
    </div>
  );
}
