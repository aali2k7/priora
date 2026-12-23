import React from "react";
import Link from "next/link";
import { EmailThread } from "@/types/email";
import { ArrowRight } from "lucide-react";

interface HighPriorityFeedProps {
  threads: EmailThread[];
  title?: string;
  emptyMessage?: string;
}

export function HighPriorityFeed({
  threads,
  title = "Priority Attention",
  emptyMessage = "No priority threads right now.",
}: HighPriorityFeedProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
          {title}
        </h3>
        <Link
          href="/inbox"
          className="text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent-primary)] flex items-center gap-1 focus-ring rounded-full px-2 py-0.5 transition-colors"
        >
          <span>Open Inbox</span>
          <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      <div className="rounded-2xl border border-[var(--border-subtle)] bg-white/85 backdrop-blur-md divide-y divide-[var(--border-subtle)] overflow-hidden shadow-[var(--shadow-subtle)]">
        {threads.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--text-muted)]">
            {emptyMessage}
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
                className="flex items-center justify-between px-5 py-3.5 hover:bg-[#F5F6FA] transition-colors gap-3 group focus-ring"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full shrink-0 ${
                      isUrgent
                        ? "bg-[var(--status-urgent)]"
                        : isAction
                        ? "bg-[var(--status-action)]"
                        : thread.isUnread
                        ? "bg-[var(--accent-primary)]"
                        : "bg-[var(--text-muted)]/35"
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                        {thread.participants[0]?.name || "Sender"}
                      </p>
                      {isUrgent && (
                        <span className="rounded-full bg-[var(--status-urgent-subtle)] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[var(--status-urgent)]">
                          Urgent
                        </span>
                      )}
                      {!isUrgent && isAction && (
                        <span className="rounded-full bg-[var(--status-action-subtle)] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-[var(--status-action)]">
                          Action
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] truncate group-hover:text-[var(--text-primary)] transition-colors">
                      {thread.subject}
                    </p>
                  </div>
                </div>

                <span className="text-[11px] font-mono tabular-nums text-[var(--text-muted)] shrink-0">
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
