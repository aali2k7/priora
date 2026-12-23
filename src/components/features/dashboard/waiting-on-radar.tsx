"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Send, RefreshCw } from "lucide-react";
import { WaitingOnItem } from "@/server/services/waiting-on-service";

export function WaitingOnRadar() {
  const [items, setItems] = useState<WaitingOnItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadWaitingOn = useCallback(async () => {
    try {
      const res = await fetch("/api/ai/waiting-on");
      if (res.ok) {
        const data = await res.json();
        setItems(data.data || []);
      }
    } catch (err) {
      console.warn("[WaitingOnRadar] Fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const res = await fetch("/api/ai/waiting-on");
        if (res.ok && !cancelled) {
          const data = await res.json();
          setItems(data.data || []);
        }
      } catch (err) {
        console.warn("[WaitingOnRadar] Fetch error:", err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRefresh = () => {
    setIsLoading(true);
    void loadWaitingOn();
  };

  const overdueCount = items.filter((i) => i.status === "OVERDUE").length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
            Waiting On
          </h3>
          {overdueCount > 0 && (
            <span className="rounded-full bg-[var(--status-urgent-subtle)] border border-[var(--status-urgent-border)] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--status-urgent)]">
              {overdueCount} delayed
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={isLoading}
          aria-label="Refresh Waiting On list"
          className="rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer focus-ring"
          title="Refresh Waiting On"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin text-[var(--accent-primary)]" : ""}`} />
        </button>
      </div>

      <div className="glass-card rounded-2xl p-4 space-y-2.5">
        {isLoading && items.length === 0 ? (
          <div className="py-8 text-center text-xs text-[var(--text-muted)] space-y-2">
            <RefreshCw className="h-4 w-4 animate-spin mx-auto text-[var(--accent-primary)]" />
            <p>Checking pending replies...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-subtle)] py-8 px-4 text-center space-y-1">
            <p className="text-xs font-semibold text-[var(--text-primary)]">Nothing blocked</p>
            <p className="text-xs text-[var(--text-secondary)]">
              All active threads are moving forward without pending external replies.
            </p>
          </div>
        ) : (
          items.map((item) => {
            const isOverdue = item.status === "OVERDUE";
            return (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 hover:border-[var(--border-hover)] transition-colors gap-2.5"
              >
                <div className="space-y-1 min-w-0 pr-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-tight border ${
                        isOverdue
                          ? "bg-[var(--status-urgent-subtle)] text-[var(--status-urgent)] border-[var(--status-urgent-border)]"
                          : "bg-[var(--status-action-subtle)] text-[var(--status-action)] border-[var(--status-action-border)]"
                      }`}
                    >
                      {isOverdue ? "Delayed" : "Pending"}
                    </span>

                    <span className="truncate text-xs font-semibold text-[var(--text-primary)]">
                      {item.topic}
                    </span>
                  </div>

                  <p className="text-xs text-[var(--text-secondary)] line-clamp-1">
                    {item.deliverable}
                  </p>

                  <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                    <span>
                      Awaiting <strong className="font-medium text-[var(--text-secondary)]">{item.ownerName}</strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.dueDateText}</span>
                  </div>
                </div>

                <div className="flex items-center shrink-0">
                  <Link
                    href="/inbox?view=focused"
                    className="lusion-pill border border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:bg-[var(--accent-primary-subtle)] hover:border-[var(--accent-primary-border)] hover:text-[var(--accent-primary)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus-ring"
                  >
                    <span>Nudge</span>
                    <Send className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
