"use client";

import React from "react";
import dynamic from "next/dynamic";
import { useSearchParams, useRouter } from "next/navigation";
import { EmailThread } from "@/types/email";
import { ThreadFeedList, ViewMode, FocusedSubFilter, InboxSubFilter } from "./thread-feed-list";
import { ThreadReader } from "./thread-reader";
import { NetworkAwareLoader } from "@/components/ui/network-aware-loader";
import { Inbox, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getCachedThreads, setCachedThreads } from "@/lib/client-cache";

const ScheduledOutboxView = dynamic(
  () => import("./scheduled-outbox-view").then((m) => m.ScheduledOutboxView),
  {
    ssr: false,
    loading: () => <NetworkAwareLoader title="Loading scheduled queue..." />,
  }
);

interface ThreePaneWorkspaceProps {
  initialThreads?: EmailThread[];
  initialThreadId?: string;
  initialAction?: string;
  initialView?: ViewMode;
}

export function ThreePaneWorkspace({
  initialThreads = [],
  initialThreadId,
  initialAction,
  initialView = "inbox",
}: ThreePaneWorkspaceProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlView = (searchParams.get("view") as ViewMode) || null;

  const [threads, setThreads] = React.useState<EmailThread[]>(initialThreads);
  const [isLoading, setIsLoading] = React.useState(initialThreads.length === 0);
  const [isSyncing, setIsSyncing] = React.useState(false);
  const [internalViewMode, setInternalViewMode] = React.useState<ViewMode>(initialView);
  const viewMode = urlView || internalViewMode;

  const [inboxFilter, setInboxFilter] = React.useState<InboxSubFilter>("all");
  const [focusedFilter, setFocusedFilter] = React.useState<FocusedSubFilter>("all");
  const [activeThreadId, setActiveThreadId] = React.useState<string>(initialThreadId || "");
  const [isMobileViewThread, setIsMobileViewThread] = React.useState(!!initialThreadId);

  // Restore cached threads asynchronously and sync live inbox
  React.useEffect(() => {
    let ignore = false;

    async function loadWorkspaceData() {
      const cached = getCachedThreads();
      if (cached && cached.length > 0 && !ignore) {
        setThreads(cached);
        setIsLoading(false);
        if (!initialThreadId || !cached.some((t: EmailThread) => t.id === initialThreadId)) {
          setActiveThreadId((prev) => prev || cached[0].id);
        }
      }

      try {
        const res = await fetch("/api/gmail/threads");
        if (res.ok && !ignore) {
          const data = await res.json();
          setIsSyncing(!!data.isSyncing);
          if (data.threads) {
            setThreads(data.threads);
            setCachedThreads(data.threads);
            if (
              data.threads.length > 0 &&
              (!initialThreadId || !data.threads.some((t: EmailThread) => t.id === initialThreadId))
            ) {
              setActiveThreadId((prev) => prev || data.threads[0].id);
            }
          }
        }
      } catch (err) {
        console.error("[Workspace] Error loading threads:", err);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    queueMicrotask(() => {
      void loadWorkspaceData();
    });

    const handleRefresh = () => {
      void loadWorkspaceData();
    };

    window.addEventListener("priora-email-sent", handleRefresh);
    window.addEventListener("priora-email-synced", handleRefresh);

    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource("/api/events");
      eventSource.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.type === "new-email" || payload.type === "sync-complete") {
            void loadWorkspaceData();
          }
        } catch {
          // heartbeat
        }
      };
    } catch (sseErr) {
      console.warn("[Workspace] SSE connection warning:", sseErr);
    }

    return () => {
      ignore = true;
      window.removeEventListener("priora-email-sent", handleRefresh);
      window.removeEventListener("priora-email-synced", handleRefresh);
      if (eventSource) {
        eventSource.close();
      }
    };
  }, [initialThreadId]);

  // One-time sync check if inbox is empty while initial background sync runs
  React.useEffect(() => {
    if (!isSyncing || threads.length > 0) return;

    let ignore = false;

    const pollInitialSync = async () => {
      try {
        const res = await fetch("/api/gmail/threads");
        if (res.ok && !ignore) {
          const data = await res.json();
          setIsSyncing(!!data.isSyncing);
          if (data.threads && data.threads.length > 0) {
            setThreads(data.threads);
            setCachedThreads(data.threads);
            setActiveThreadId((prev) => prev || data.threads[0]?.id || "");
          }
        }
      } catch (err) {
        console.error("[Workspace] Error checking initial sync:", err);
      }
    };

    const timerId = setTimeout(() => {
      void pollInitialSync();
    }, 5000);

    return () => {
      ignore = true;
      clearTimeout(timerId);
    };
  }, [isSyncing, threads.length]);

  const isThreadFocused = (t: EmailThread): boolean => {
    if (t.isArchived) return false;
    if (!t.analyzedAt) return false;

    const hasHighUrgency = typeof t.urgencyScore === "number" && t.urgencyScore >= 60;
    const hasHighImportance = typeof t.importanceScore === "number" && t.importanceScore >= 60;
    const isUrgentPriority = t.priority === "urgent" || t.priority === "high";
    const isActionCategory =
      t.category === "action_required" || t.category === "deadline_today" || t.category === "vip";
    const hasActionRequired = t.actionRequired === true;

    return (
      hasHighUrgency || hasHighImportance || isUrgentPriority || isActionCategory || hasActionRequired
    );
  };

  const filteredThreads = React.useMemo(() => {
    if (viewMode === "archived") {
      return threads.filter((t) => t.isArchived);
    }

    if (viewMode === "focused") {
      const focusedThreads = threads.filter(isThreadFocused);
      if (focusedFilter === "urgent") {
        return focusedThreads.filter(
          (t) =>
            t.priority === "urgent" ||
            (typeof t.urgencyScore === "number" && t.urgencyScore >= 75)
        );
      }
      if (focusedFilter === "action_needed") {
        return focusedThreads.filter(
          (t) => t.actionRequired === true || t.category === "action_required"
        );
      }
      if (focusedFilter === "vip") {
        return focusedThreads.filter(
          (t) => t.category === "vip" || t.participants.some((p) => p.isVIP)
        );
      }
      return focusedThreads;
    }

    const inboxThreads = threads.filter((t) => !t.isArchived);
    if (inboxFilter === "unread") {
      return inboxThreads.filter((t) => t.isUnread);
    }
    return inboxThreads;
  }, [threads, viewMode, inboxFilter, focusedFilter]);

  const activeThread =
    filteredThreads.find((t) => t.id === activeThreadId) || filteredThreads[0];

  const handleViewModeChange = (mode: ViewMode) => {
    setInternalViewMode(mode);
    router.replace(`/inbox?view=${mode}`, { scroll: false });
    const targetThreads = threads.filter((t) => {
      if (mode === "archived") return t.isArchived;
      if (mode === "focused") return isThreadFocused(t);
      return !t.isArchived;
    });
    if (targetThreads.length > 0) {
      setActiveThreadId(targetThreads[0].id);
    }
  };

  const handleThreadUpdated = React.useCallback(async () => {
    try {
      const res = await fetch("/api/gmail/threads");
      if (res.ok) {
        const data = await res.json();
        if (data.threads) {
          setThreads(data.threads);
          setCachedThreads(data.threads);
        }
      }
    } catch (err) {
      console.error("[Workspace] Error refreshing threads:", err);
    }
  }, []);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      if (e.key === "j" || e.key === "J") {
        e.preventDefault();
        const currIdx = filteredThreads.findIndex((t) => t.id === activeThreadId);
        if (currIdx < filteredThreads.length - 1) {
          setActiveThreadId(filteredThreads[currIdx + 1].id);
        }
      } else if (e.key === "k" || e.key === "K") {
        e.preventDefault();
        const currIdx = filteredThreads.findIndex((t) => t.id === activeThreadId);
        if (currIdx > 0) {
          setActiveThreadId(filteredThreads[currIdx - 1].id);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [filteredThreads, activeThreadId]);

  const handleSelectThread = (id: string) => {
    setActiveThreadId(id);
    setIsMobileViewThread(true);
  };

  if (isLoading || (isSyncing && threads.length === 0)) {
    return (
      <NetworkAwareLoader
        title="Loading inbox..."
        onRetry={() => window.location.reload()}
      />
    );
  }

  if (viewMode === "scheduled") {
    return (
      <div className="flex h-full w-full overflow-hidden">
        <div className="flex-1 min-w-0 h-full overflow-hidden">
          <ScheduledOutboxView />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full overflow-hidden">
      {/* Left Pane: Translucent Glass Thread Feed */}
      <div
        className={`glass-chrome w-full lg:w-[376px] xl:w-[412px] shrink-0 h-full border-r border-[var(--border-subtle)] ${
          isMobileViewThread ? "hidden lg:block" : "block"
        }`}
      >
        <ThreadFeedList
          threads={filteredThreads}
          totalInboxCount={threads.filter((t) => !t.isArchived).length}
          totalFocusedCount={threads.filter(isThreadFocused).length}
          totalArchivedCount={threads.filter((t) => t.isArchived).length}
          activeThreadId={activeThread?.id}
          onSelectThread={handleSelectThread}
          viewMode={viewMode}
          onViewModeChange={handleViewModeChange}
          inboxFilter={inboxFilter}
          onInboxFilterChange={setInboxFilter}
          focusedFilter={focusedFilter}
          onFocusedFilterChange={setFocusedFilter}
        />
      </div>

      {/* Right Pane: Architectural Thread Reader */}
      <div
        className={`flex-1 min-w-0 h-full overflow-hidden ${
          !isMobileViewThread ? "hidden lg:block" : "block"
        }`}
      >
        {activeThread ? (
          <div className="flex flex-col h-full">
            <div className="glass-chrome lg:hidden p-2.5 border-b border-[var(--border-subtle)] flex items-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsMobileViewThread(false)}
                className="text-xs text-[var(--text-secondary)]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to list</span>
              </Button>
            </div>

            <ThreadReader
              key={activeThread.id}
              thread={activeThread}
              onThreadUpdated={handleThreadUpdated}
              autoOpenReply={initialAction === "reply"}
            />
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center p-8 text-center">
            <div className="glass-card rounded-3xl px-8 py-7 max-w-sm space-y-2 relative">
              <span aria-hidden="true" className="crosshair-mark absolute top-3 left-3 opacity-20" />
              <span aria-hidden="true" className="crosshair-mark absolute bottom-3 right-3 opacity-20" />
              <Inbox className="h-7 w-7 text-[var(--text-muted)] mx-auto" />
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                No conversation selected
              </p>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Select a thread on the left to read messages, triage quickly, or compose a reply.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
