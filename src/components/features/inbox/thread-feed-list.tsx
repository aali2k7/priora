"use client";

import React from "react";
import { EmailThread } from "@/types/email";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { FollowUpTriageBanner } from "./followup-triage-card";

export type ViewMode = "inbox" | "focused" | "archived" | "scheduled";
export type InboxSubFilter = "all" | "unread";
export type FocusedSubFilter = "all" | "urgent" | "action_needed" | "vip";

interface ThreadFeedListProps {
  threads: EmailThread[];
  totalInboxCount: number;
  totalFocusedCount: number;
  totalArchivedCount: number;
  activeThreadId?: string;
  onSelectThread: (id: string) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  inboxFilter: InboxSubFilter;
  onInboxFilterChange: (filter: InboxSubFilter) => void;
  focusedFilter: FocusedSubFilter;
  onFocusedFilterChange: (filter: FocusedSubFilter) => void;
}

export function ThreadFeedList({
  threads,
  totalInboxCount,
  totalFocusedCount,
  totalArchivedCount,
  activeThreadId,
  onSelectThread,
  viewMode,
  onViewModeChange,
  inboxFilter,
  onInboxFilterChange,
  focusedFilter,
  onFocusedFilterChange,
}: ThreadFeedListProps) {
  const [searchQuery, setSearchQuery] = React.useState("");
  const deferredQuery = React.useDeferredValue(searchQuery);

  const filteredThreads = React.useMemo(() => {
    const query = deferredQuery.trim().toLowerCase();
    if (!query) return threads;
    return threads.filter(
      (t) =>
        t.subject.toLowerCase().includes(query) ||
        t.snippet.toLowerCase().includes(query) ||
        t.participants.some(
          (p) => p.name.toLowerCase().includes(query) || p.email.toLowerCase().includes(query)
        )
    );
  }, [threads, deferredQuery]);

  return (
    <div className="flex flex-col h-full min-w-0 select-none">
      {/* Header & Glass Pill View Switcher */}
      <div className="p-3.5 border-b border-[var(--border-subtle)] space-y-2.5">
        <div className="flex items-center p-1 rounded-full bg-[var(--bg-canvas)]/75 border border-[var(--border-subtle)]">
          {(
            [
              { id: "inbox", label: "Inbox", count: totalInboxCount },
              { id: "focused", label: "Focused", count: totalFocusedCount },
              { id: "archived", label: "Archived", count: totalArchivedCount },
            ] as const
          ).map((tab) => {
            const isActive = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onViewModeChange(tab.id)}
                className={cn(
                  "flex-1 py-1.5 px-2 text-center text-xs rounded-full transition-all cursor-pointer focus-ring tabular-nums",
                  isActive
                    ? tab.id === "focused"
                      ? "bg-[var(--accent-obsidian)] text-white shadow-[var(--shadow-subtle)] font-semibold"
                      : "bg-[var(--bg-surface-hover)] text-[var(--text-primary)] shadow-[var(--shadow-subtle)] font-semibold"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium"
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "text-[10px] ml-1",
                    isActive && tab.id === "focused" ? "text-white/75" : "text-[var(--text-muted)]"
                  )}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Sub-Filters */}
        {viewMode === "focused" && (
          <div className="flex items-center gap-1 overflow-x-auto custom-scrollbar pb-0.5">
            {(
              [
                { id: "all", label: "All Focused" },
                { id: "urgent", label: "Urgent" },
                { id: "action_needed", label: "Needs Action" },
                { id: "vip", label: "VIP" },
              ] as const
            ).map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => onFocusedFilterChange(filter.id)}
                className={cn(
                  "px-2.5 py-1 rounded-full text-[11px] font-medium shrink-0 transition-colors cursor-pointer focus-ring border",
                  focusedFilter === filter.id
                    ? "bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary-border)] font-semibold"
                    : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
        )}

        {viewMode === "inbox" && (
          <div className="flex items-center gap-1 overflow-x-auto custom-scrollbar pb-0.5">
            {(
              [
                { id: "all", label: "All Mail" },
                { id: "unread", label: "Unread" },
              ] as const
            ).map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => onInboxFilterChange(filter.id)}
                className={cn(
                  "px-2.5 py-1 rounded-full text-[11px] font-medium shrink-0 transition-colors cursor-pointer focus-ring border",
                  inboxFilter === filter.id
                    ? "bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary-border)] font-semibold"
                    : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
        )}

        {/* Search Input Pill */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-2 h-3.5 w-3.5 text-[var(--text-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Filter ${viewMode}...`}
            aria-label={`Filter ${viewMode} threads`}
            className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-8.5 pr-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-hover)] focus-ring transition-colors"
          />
        </div>
      </div>

      {/* Follow-Up Banner */}
      <FollowUpTriageBanner onSelectThread={onSelectThread} />

      {/* Crisp Hairline Thread List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar divide-y divide-[var(--border-subtle)]">
        {filteredThreads.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--text-muted)]">
            {viewMode === "focused"
              ? "No focused emails matching active filter."
              : "No emails in this view."}
          </div>
        ) : (
          filteredThreads.map((thread) => {
            const isSelected = thread.id === activeThreadId;
            const senderName = thread.participants[0]?.name || "Unknown";
            const isUrgent =
              thread.priority === "urgent" ||
              (typeof thread.urgencyScore === "number" && thread.urgencyScore >= 75);
            const isAction =
              thread.actionRequired === true || thread.category === "action_required";
            const isVip = thread.category === "vip" || thread.participants.some((p) => p.isVIP);

            return (
              <button
                key={thread.id}
                type="button"
                onClick={() => onSelectThread(thread.id)}
                className={cn(
                  "w-full text-left px-4 py-3.5 transition-colors duration-150 relative group cursor-pointer focus-ring",
                  isSelected
                    ? "bg-[var(--bg-surface-selected)]"
                    : "hover:bg-[var(--bg-surface-hover)] bg-transparent"
                )}
              >
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[var(--accent-primary)]"
                  />
                )}

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {thread.isUnread && (
                      <span
                        aria-label="Unread"
                        className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)] shrink-0"
                      />
                    )}

                    <span
                      className={cn(
                        "text-xs truncate",
                        thread.isUnread
                          ? "font-semibold text-[var(--text-primary)]"
                          : "font-medium text-[var(--text-primary)]"
                      )}
                    >
                      {senderName}
                    </span>

                    {isUrgent && (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-[var(--status-urgent)] shrink-0"
                        title="Urgent"
                      />
                    )}
                    {isAction && !isUrgent && (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-[var(--status-action)] shrink-0"
                        title="Action needed"
                      />
                    )}
                    {isVip && (
                      <span className="text-[10px] font-medium px-1.5 py-0.2 rounded-full bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary-border)] shrink-0">
                        VIP
                      </span>
                    )}
                  </div>

                  <span className="text-[11px] tabular-nums text-[var(--text-muted)] shrink-0">
                    {thread.lastMessageTimestamp}
                  </span>
                </div>

                <p
                  className={cn(
                    "text-xs truncate mt-1 transition-colors",
                    thread.isUnread
                      ? "font-semibold text-[var(--text-primary)]"
                      : "font-normal text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]"
                  )}
                >
                  {thread.subject}
                </p>

                <p className="text-[11px] text-[var(--text-secondary)] line-clamp-1 mt-0.5 leading-relaxed opacity-85">
                  {thread.snippet}
                </p>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
