"use client";

import React from "react";
import { Clock, RefreshCw } from "lucide-react";
import { AISummary } from "@/types/ai";
import { Button } from "@/components/ui/button";
import { PriorityExplainabilityPopover } from "./priority-explainability-popover";

interface AISummaryBannerProps {
  summary: AISummary;
  onReanalyze?: () => void;
  isReanalyzing?: boolean;
}

export function AISummaryBanner({ summary, onReanalyze, isReanalyzing }: AISummaryBannerProps) {
  const isAnalyzed = Boolean(summary.analyzedAt);
  const keyInfo = isAnalyzed ? summary.keyInformation : undefined;
  const insights = isAnalyzed ? summary.aiInsights : undefined;
  const recAction = isAnalyzed ? summary.recommendedAction : undefined;

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/55 p-4 space-y-3.5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            Thread Summary
          </span>
          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
            {isAnalyzed ? "Saved" : "Pending"}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onReanalyze && (
            <Button
              variant="outline"
              size="sm"
              onClick={onReanalyze}
              disabled={isReanalyzing}
              className="min-h-7 px-2.5 text-[11px]"
              title="Refresh summary"
            >
              <RefreshCw
                className={`h-3 w-3 ${isReanalyzing ? "animate-spin text-[var(--accent-primary)]" : "text-[var(--text-muted)]"}`}
              />
              <span>{isReanalyzing ? "Updating..." : isAnalyzed ? "Refresh" : "Summarize"}</span>
            </Button>
          )}

          {isAnalyzed && (
            <PriorityExplainabilityPopover
              urgencyScore={summary.urgencyScore}
              importanceScore={summary.importanceScore}
              category={summary.keyInformation?.program || undefined}
            />
          )}
        </div>
      </div>

      {/* Brief */}
      {isAnalyzed ? (
        <p className="text-xs text-[var(--text-primary)] leading-relaxed">
          {summary.executiveBrief}
        </p>
      ) : (
        <div className="flex items-center gap-2 py-1 text-xs text-[var(--text-secondary)]">
          <Clock className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />
          <span>Summary pending. Select Summarize to extract key details.</span>
        </div>
      )}

      {/* Decision Needed */}
      {isAnalyzed && summary.keyDecisionRequired && (
        <div className="p-3 rounded-xl bg-[var(--status-action-subtle)] border border-[var(--status-action-border)] space-y-0.5">
          <span className="text-[11px] font-semibold text-[var(--status-action)] block">
            Decision needed
          </span>
          <p className="text-xs text-[var(--text-primary)] leading-relaxed">
            {summary.keyDecisionRequired}
          </p>
        </div>
      )}

      {/* Recommended Action */}
      {isAnalyzed && recAction && (
        <div className="pt-2.5 border-t border-[var(--border-subtle)] space-y-1">
          <span className="text-[11px] font-medium text-[var(--text-muted)] block">
            Suggested next step
          </span>
          <p className="text-xs font-semibold text-[var(--text-primary)]">
            {recAction.actionTitle}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
            {recAction.reasoning}
          </p>
        </div>
      )}

      {/* Extracted Context */}
      {isAnalyzed &&
        keyInfo &&
        (keyInfo.studentName || keyInfo.requestedDates || keyInfo.program || keyInfo.reason) && (
          <div className="pt-2.5 border-t border-[var(--border-subtle)] space-y-2">
            <span className="text-[11px] font-medium text-[var(--text-muted)] block">
              Details
            </span>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {keyInfo.studentName && (
                <div>
                  <span className="text-[10px] text-[var(--text-muted)] block">Contact</span>
                  <span className="font-medium text-[var(--text-primary)]">
                    {keyInfo.studentName}
                  </span>
                </div>
              )}
              {keyInfo.requestedDates && (
                <div>
                  <span className="text-[10px] text-[var(--text-muted)] block">Dates</span>
                  <span className="font-medium text-[var(--status-action)]">
                    {keyInfo.requestedDates}
                  </span>
                </div>
              )}
              {keyInfo.program && (
                <div className="col-span-2">
                  <span className="text-[10px] text-[var(--text-muted)] block">Project</span>
                  <span className="text-[var(--text-primary)]">{keyInfo.program}</span>
                </div>
              )}
            </div>
          </div>
        )}

      {/* Commitments */}
      {isAnalyzed && summary.commitments && summary.commitments.length > 0 && (
        <div className="pt-2.5 border-t border-[var(--border-subtle)] space-y-2">
          <span className="text-[11px] font-medium text-[var(--text-muted)] block">
            Commitments & Deadlines
          </span>
          <div className="space-y-1.5">
            {summary.commitments.map((comm) => (
              <div
                key={comm.id}
                className="flex items-start gap-2.5 rounded-xl bg-[var(--bg-surface)] p-2.5 text-xs border border-[var(--border-subtle)]"
              >
                <input
                  type="checkbox"
                  className="mt-0.5 h-3.5 w-3.5 rounded border-[var(--border-subtle)] accent-[var(--accent-primary)] cursor-pointer"
                />
                <div className="space-y-1 min-w-0">
                  <span className="font-medium text-[var(--text-primary)] block">
                    {comm.task}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold border ${
                        comm.owner === "YOU"
                          ? "bg-[var(--status-action-subtle)] text-[var(--status-action)] border-[var(--status-action-border)]"
                          : comm.owner === "COUNTERPARTY"
                          ? "bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary-border)]"
                          : "bg-[var(--status-ai-subtle)] text-[var(--status-ai)] border-[var(--status-ai-border)]"
                      }`}
                    >
                      {comm.ownerName ? `${comm.owner}: ${comm.ownerName}` : comm.owner}
                    </span>

                    {comm.deadlineText && (
                      <span
                        className={`rounded-full px-2 py-0.5 font-medium border ${
                          comm.deadlineType === "HARD_DEADLINE"
                            ? "bg-[var(--status-urgent-subtle)] text-[var(--status-urgent)] border-[var(--status-urgent-border)] font-semibold"
                            : "bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-subtle)]"
                        }`}
                      >
                        {comm.deadlineText}
                      </span>
                    )}

                    {comm.confidenceScore < 80 && (
                      <span className="rounded-full bg-[var(--status-action-subtle)] border border-[var(--status-action-border)] px-2 py-0.5 text-[10px] text-[var(--status-action)]">
                        Verify
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Key Takeaways */}
      {isAnalyzed && insights && insights.length > 0 && (
        <div className="pt-2.5 border-t border-[var(--border-subtle)] space-y-1.5">
          <span className="text-[11px] font-medium text-[var(--text-muted)] block">
            Key Takeaways
          </span>
          <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
            {insights.map((ins, i) => (
              <li key={i} className="flex items-start gap-2 leading-relaxed">
                <span aria-hidden="true" className="mt-1.5 h-1 w-1 rounded-full bg-[var(--accent-primary)] shrink-0" />
                <span>{ins}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
