"use client";

import React, { useState, useEffect } from "react";
import { Clock, ChevronRight } from "lucide-react";
import { FollowUpCandidate } from "@/server/services/followup-service";

interface FollowUpTriageBannerProps {
  onSelectThread: (threadId: string) => void;
}

export function FollowUpTriageBanner({
  onSelectThread,
}: FollowUpTriageBannerProps) {
  const [candidates, setCandidates] = useState<FollowUpCandidate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const res = await fetch("/api/ai/followups?minDays=2");
        if (res.ok && !ignore) {
          const data = await res.json();
          if (data.data) {
            setCandidates(data.data);
          }
        }
      } catch (err) {
        console.warn("[FollowUpTriageBanner] Error fetching:", err);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    void load();
    return () => {
      ignore = true;
    };
  }, []);

  if (isLoading || candidates.length === 0) {
    return null;
  }

  return (
    <div className="mx-3 my-2.5 rounded-2xl border border-[var(--status-action-border)] bg-[var(--status-action-subtle)]/90 p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Clock className="h-3.5 w-3.5 text-[var(--status-action)] shrink-0" />
          <span className="text-xs font-semibold text-[var(--text-primary)] truncate tabular-nums">
            {candidates.length} awaiting reply
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((v) => !v)}
          aria-expanded={isExpanded}
          className="text-[11px] font-semibold text-[var(--status-action)] hover:underline cursor-pointer shrink-0 focus-ring rounded-full px-1.5"
        >
          {isExpanded ? "Hide" : "View"}
        </button>
      </div>

      <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
        Sent messages with no reply in 2+ days.
      </p>

      {isExpanded && (
        <div className="space-y-1.5 pt-2 border-t border-[var(--status-action-border)]">
          {candidates.slice(0, 4).map((c) => (
            <button
              key={c.threadId}
              type="button"
              onClick={() => onSelectThread(c.threadId)}
              className="flex w-full items-center justify-between rounded-xl bg-[var(--bg-surface)] px-2.5 py-2 text-left text-xs border border-[var(--border-subtle)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-surface-hover)] cursor-pointer transition-colors focus-ring"
            >
              <div className="min-w-0 pr-2">
                <p className="truncate font-medium text-[var(--text-primary)] text-[11px]">
                  {c.subject}
                </p>
                <p className="truncate text-[10px] text-[var(--text-muted)] tabular-nums">
                  {c.recipientEmail} · {c.daysWaiting}d waiting
                </p>
              </div>
              <ChevronRight className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
