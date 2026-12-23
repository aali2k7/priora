"use client";

import React, { useState, useEffect } from "react";
import { History, Clock } from "lucide-react";
import { RelationshipContext } from "@/server/services/relationship-service";

interface RelationshipContextCardProps {
  threadId: string;
}

export function RelationshipContextCard({
  threadId,
}: RelationshipContextCardProps) {
  const [context, setContext] = useState<RelationshipContext | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const res = await fetch(
          `/api/ai/relationship-context?threadId=${encodeURIComponent(threadId)}`
        );
        if (res.ok && !ignore) {
          const data = await res.json();
          if (data.data) {
            setContext(data.data);
          }
        }
      } catch (err) {
        console.warn("[RelationshipContextCard] Error fetching:", err);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    void load();
    return () => {
      ignore = true;
    };
  }, [threadId]);

  if (isLoading || !context || context.relatedThreads.length === 0) {
    return null;
  }

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/55 p-4 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary-border)]">
            <History className="h-3.5 w-3.5" />
          </div>
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            Relationship History
          </span>
        </div>

        <span className="text-[11px] tabular-nums text-[var(--text-muted)] font-medium">
          {context.totalHistoricalThreads} past thread(s)
        </span>
      </div>

      <div className="space-y-1">
        <p className="text-xs text-[var(--text-primary)] font-medium leading-relaxed">
          {context.historicalContextSummary}
        </p>
        <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
          <Clock className="h-3 w-3 text-[var(--text-muted)]" />
          <span>{context.cadenceNote}</span>
        </div>
      </div>

      {context.relatedThreads.length > 0 && (
        <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
          <span className="text-[11px] font-medium text-[var(--text-muted)] block">
            Related Threads
          </span>
          <div className="space-y-1">
            {context.relatedThreads.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl bg-[var(--bg-surface)] px-3 py-2 text-xs border border-[var(--border-subtle)]"
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate font-medium text-[var(--text-primary)] text-[11px]">
                    {item.subject}
                  </p>
                  <p className="truncate text-[10px] text-[var(--text-secondary)]">
                    {item.summary || item.snippet}
                  </p>
                </div>
                <span className="shrink-0 text-[10px] tabular-nums text-[var(--text-muted)]">
                  {new Date(item.lastMessageAt).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
