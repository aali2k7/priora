"use client";

import React, { useEffect, useState } from "react";
import { Zap, Info, Sliders } from "lucide-react";

export interface PriorityFactor {
  label: string;
  impact: string;
  description: string;
}

interface PriorityExplainabilityPopoverProps {
  urgencyScore?: number;
  importanceScore?: number;
  priorityLevel?: string;
  category?: string;
  senderEmail?: string;
  onOverridePriority?: (newPriority: string) => void;
}

export function PriorityExplainabilityPopover({
  urgencyScore = 50,
  importanceScore = 50,
  priorityLevel = "NORMAL",
  category = "General",
  senderEmail,
  onOverridePriority,
}: PriorityExplainabilityPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [overrideFeedback, setOverrideFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen]);

  const factors: PriorityFactor[] = [];

  if (urgencyScore >= 70 || priorityLevel.toUpperCase() === "URGENT") {
    factors.push({
      label: "Time Sensitivity",
      impact: "+30",
      description: "Direct action or pending deadline within 24–48 hours.",
    });
  }

  if (
    category.toLowerCase().includes("vip") ||
    (senderEmail && senderEmail.includes("investor"))
  ) {
    factors.push({
      label: "Key Contact",
      impact: "+35",
      description: "Sender is recognized as a key partner or stakeholder.",
    });
  } else if (senderEmail && (senderEmail.includes("team") || senderEmail.includes("corp"))) {
    factors.push({
      label: "Team Thread",
      impact: "+20",
      description: "Internal organization message requiring coordination.",
    });
  }

  if (importanceScore >= 60) {
    factors.push({
      label: "Decision Request",
      impact: "+25",
      description: "Contains a blocking question or approval request.",
    });
  }

  if (factors.length === 0) {
    factors.push({
      label: "Standard Update",
      impact: "+10",
      description: "Routine update without immediate deadline pressure.",
    });
  }

  const handleSetPriority = (level: string) => {
    if (onOverridePriority) {
      onOverridePriority(level);
    }
    setOverrideFeedback(`Priority updated to ${level}.`);
    setTimeout(() => {
      setOverrideFeedback(null);
      setIsOpen(false);
    }, 1100);
  };

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        title="View priority score breakdown"
        className="flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-[var(--text-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer focus-ring"
      >
        <Zap className="h-3 w-3 text-[var(--status-action)]" />
        <span>Score {urgencyScore}</span>
        <Info className="h-3 w-3 text-[var(--text-muted)]" />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />

          <div className="glass-panel absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl p-4 space-y-3 animate-enter">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                <Sliders className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                <span>Priority Breakdown</span>
              </div>
              <span className="rounded-full bg-[var(--status-action-subtle)] border border-[var(--status-action-border)] px-2 py-0.5 text-[10px] font-semibold text-[var(--status-action)]">
                {priorityLevel}
              </span>
            </div>

            <div className="space-y-2 text-[11px]">
              <div>
                <div className="flex justify-between text-[var(--text-secondary)] mb-1">
                  <span>Urgency</span>
                  <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                    {urgencyScore}/100
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[var(--border-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--status-action)] transition-all duration-300"
                    style={{ width: `${Math.min(100, urgencyScore)}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[var(--text-secondary)] mb-1">
                  <span>Importance</span>
                  <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                    {importanceScore}/100
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[var(--border-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                    style={{ width: `${Math.min(100, importanceScore)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-[var(--border-subtle)]">
              <span className="text-[11px] font-medium text-[var(--text-muted)] block">
                Signals
              </span>
              <div className="space-y-1.5">
                {factors.map((f, i) => (
                  <div
                    key={i}
                    className="rounded-xl bg-[var(--bg-canvas)]/70 p-2 text-[11px] border border-[var(--border-subtle)]"
                  >
                    <div className="flex items-center justify-between font-medium text-[var(--text-primary)]">
                      <span>{f.label}</span>
                      <span className="text-[10px] font-mono text-[var(--status-success)] font-semibold">
                        {f.impact}
                      </span>
                    </div>
                    <p className="text-[10px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                      {f.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
              <span className="text-[11px] font-medium text-[var(--text-muted)] block">
                Adjust Priority
              </span>
              {overrideFeedback ? (
                <p className="text-xs text-[var(--status-success)] font-medium">
                  {overrideFeedback}
                </p>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleSetPriority("URGENT")}
                    className="flex-1 rounded-full bg-[var(--bg-surface)] py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--status-urgent)] hover:border-[var(--status-urgent-border)] border border-[var(--border-subtle)] transition-colors cursor-pointer focus-ring"
                  >
                    Urgent
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetPriority("VIP")}
                    className="flex-1 rounded-full bg-[var(--bg-surface)] py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:border-[var(--accent-primary-border)] border border-[var(--border-subtle)] transition-colors cursor-pointer focus-ring"
                  >
                    VIP
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetPriority("LOW")}
                    className="flex-1 rounded-full bg-[var(--bg-surface)] py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-hover)] border border-[var(--border-subtle)] transition-colors cursor-pointer focus-ring"
                  >
                    Lower
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
