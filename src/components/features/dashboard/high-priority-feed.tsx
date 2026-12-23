import React from "react";
import Link from "next/link";
import { EmailThread } from "@/types/email";
import { ArrowRight } from "lucide-react";

interface HighPriorityFeedProps {
  threads: EmailThread[];
}

export function HighPriorityFeed({ threads }: HighPriorityFeedProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
          Priority Attention
        </h3>
        <Link
          href="/inbox"
          className="text-xs font-medium text-[var(--accent-primary)] hover:underline flex items-center gap-1 focus-ring rounded-full px-2 py-0.5"
        >
          <span>Open Inbox</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      <div className="glass-card rounded-2xl divide-y divide-[var(--border-subtle)] overflow-hidden">
        {threads.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--text-muted)]">
            No priority threads right now.
          </div>
        ) : (
          threads.slice(0, 8).map((thread) => {
            const isUrgent =
              thread.priority === "urgent" ||
              (typeof thread.urgencyScore === "number" && thread.urgencyScore >= 75);
            const isAction =
              thread.actionRequired === true || thread.category === "action_required";

            return (
              <Link
                key={thread.id}
                href={`/inbox?threadId=${thread.id}`}
                className="flex items-center justify-between px-4 py-3.5 hover:bg-[var(--bg-surface-hover)] transition-colors gap-3 group focus-ring"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full shrink-0 ${
                      isUrgent
                        ? "bg-[var(--status-urgent)]"
                        : isAction
                        ? "bg-[var(--status-action)]"
                        : "bg-[var(--text-muted)]/40"
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                      {thread.participants[0]?.name || "Sender"}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] truncate group-hover:text-[var(--text-primary)] transition-colors">
                      {thread.subject}
                    </p>
                  </div>
                </div>

                <span className="text-[11px] tabular-nums text-[var(--text-muted)] shrink-0">
                  {thread.lastMessageTimestamp}
                </span>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
