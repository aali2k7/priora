"use client";

import React from "react";
import dynamic from "next/dynamic";
import { EmailThread } from "@/types/email";
import { AISummary } from "@/types/ai";
import type { DetectedEventInfo } from "./event-suggestion-banner";
import { Button } from "@/components/ui/button";
import {
  Archive,
  Clock,
  ChevronDown,
  ChevronUp,
  User,
  CheckCircle,
  FileText,
  Reply,
  Sparkles,
} from "lucide-react";
import { EmailService } from "@/lib/email-service";
import { getCachedSummary, setCachedSummary } from "@/lib/client-cache";

const AISummaryBanner = dynamic(
  () => import("./ai-summary-banner").then((m) => m.AISummaryBanner),
  { ssr: false }
);
const AIDraftComposer = dynamic(
  () => import("./ai-draft-composer").then((m) => m.AIDraftComposer),
  { ssr: false }
);
const EventSuggestionBanner = dynamic(
  () => import("./event-suggestion-banner").then((m) => m.EventSuggestionBanner),
  { ssr: false }
);
const RelationshipContextCard = dynamic(
  () => import("./relationship-context-card").then((m) => m.RelationshipContextCard),
  { ssr: false }
);

interface ThreadReaderProps {
  thread: EmailThread;
  onThreadUpdated: () => void;
  autoOpenReply?: boolean;
}

export function ThreadReader({ thread, onThreadUpdated, autoOpenReply }: ThreadReaderProps) {
  const [fetchedSummary, setFetchedSummary] = React.useState<AISummary | null>(null);
  const [isReanalyzing, setIsReanalyzing] = React.useState(false);
  const [isReplyOpen, setIsReplyOpen] = React.useState(!!autoOpenReply);
  const [expandedMessages, setExpandedMessages] = React.useState<Record<string, boolean>>({});
  const [isArchiving, setIsArchiving] = React.useState(false);
  const [isSnoozing, setIsSnoozing] = React.useState(false);
  const [isSentSuccess, setIsSentSuccess] = React.useState(false);
  const [isEventDismissed, setIsEventDismissed] = React.useState(false);
  const [showContextDrawer, setShowContextDrawer] = React.useState(false);

  const persistedSummary: AISummary | null = React.useMemo(() => {
    if (thread.analyzedAt && (thread.aiSummary || thread.executiveBrief)) {
      return {
        threadId: thread.id,
        executiveBrief: thread.executiveBrief || thread.aiSummary || "Analysis completed.",
        bulletPoints: [thread.snippet || "Conversation details available in history."],
        urgencyScore: thread.urgencyScore ?? undefined,
        importanceScore: thread.importanceScore ?? undefined,
        actionRequired: thread.actionRequired ?? undefined,
        analyzedAt: thread.analyzedAt,
      };
    }
    return null;
  }, [
    thread.id,
    thread.analyzedAt,
    thread.aiSummary,
    thread.executiveBrief,
    thread.snippet,
    thread.urgencyScore,
    thread.importanceScore,
    thread.actionRequired,
  ]);

  const summary = fetchedSummary ?? persistedSummary;

  React.useEffect(() => {
    if (persistedSummary) {
      setCachedSummary(thread.id, persistedSummary);
      return;
    }

    let ignore = false;

    async function fetchSummary() {
      const cached = getCachedSummary(thread.id);
      if (cached && (cached.executiveBrief || cached.bulletPoints?.length)) {
        if (!ignore) setFetchedSummary(cached);
        return;
      }

      try {
        const res = await fetch(`/api/ai/summary?threadId=${encodeURIComponent(thread.id)}`);
        if (res.ok && !ignore) {
          const data = await res.json();
          if (data.summary) {
            setFetchedSummary(data.summary);
            setCachedSummary(thread.id, data.summary);
            return;
          }
        }
      } catch (err) {
        console.warn("[ThreadReader] Failed to fetch summary from API:", err);
      }

      if (!ignore) {
        setFetchedSummary({
          threadId: thread.id,
          executiveBrief: "Summary pending",
          bulletPoints: ["This thread is queued for analysis."],
          analyzedAt: undefined,
        });
      }
    }

    void fetchSummary();

    return () => {
      ignore = true;
    };
  }, [thread.id, persistedSummary]);

  const detectedEvent: DetectedEventInfo | null = React.useMemo(() => {
    if (isEventDismissed) return null;
    const subj = thread.subject || "";
    const isMeetingSubject = /meeting|sync|call|demo|catchup|interview|dinner|lunch|flight|webinar/i.test(subj);
    const requestedDates = summary?.keyInformation?.requestedDates;

    if (isMeetingSubject || requestedDates) {
      const now = new Date();
      const start = new Date(now);
      start.setDate(start.getDate() + 1);
      start.setHours(14, 0, 0, 0);
      const end = new Date(start);
      end.setHours(14, 30, 0, 0);

      const formatted =
        requestedDates ||
        `${start.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} · 2:00 PM – 2:30 PM`;

      return {
        title: subj.replace(/^Re:\s*/i, ""),
        startDateTime: start.toISOString(),
        endDateTime: end.toISOString(),
        formattedDate: formatted,
        location: "Google Meet",
        attendees: thread.participants.map((p) => p.email).filter(Boolean),
        description: summary?.executiveBrief || thread.snippet || undefined,
      };
    }
    return null;
  }, [thread, summary, isEventDismissed]);

  const handleReanalyze = async () => {
    setIsReanalyzing(true);
    try {
      const res = await fetch("/api/ai/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ threadId: thread.id, force: true }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.summary) {
          setFetchedSummary(data.summary);
          setCachedSummary(thread.id, data.summary);
          onThreadUpdated();
        }
      }
    } catch (err) {
      console.error("[ThreadReader] Error re-analyzing thread:", err);
    } finally {
      setIsReanalyzing(false);
    }
  };

  const handleArchive = async () => {
    setIsArchiving(true);
    await EmailService.archiveThread(thread.id);
    setIsArchiving(false);
    onThreadUpdated();
  };

  const handleSnooze = async () => {
    setIsSnoozing(true);
    await EmailService.snoozeThread(thread.id);
    setIsSnoozing(false);
    onThreadUpdated();
  };

  const toggleMessage = (id: string, defaultOpen: boolean) => {
    setExpandedMessages((prev) => ({
      ...prev,
      [id]: !(prev[id] ?? defaultOpen),
    }));
  };

  const handleSentSuccess = () => {
    setIsSentSuccess(true);
    setTimeout(() => {
      onThreadUpdated();
    }, 1200);
  };

  const primarySender = thread.participants[0] || { name: "Sender", email: "" };
  const lastIndex = thread.messages.length - 1;

  return (
    <div className="flex flex-col h-full p-5 md:p-8 overflow-y-auto custom-scrollbar space-y-5 max-w-4xl mx-auto w-full">
      {/* 1. Architectural Subject & Sender Header */}
      <header className="space-y-1.5 pt-1">
        <h2 className="text-xl md:text-2xl font-semibold text-[var(--text-primary)] leading-tight tracking-[-0.02em]">
          {thread.subject}
        </h2>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-secondary)]">
          <span className="font-medium text-[var(--text-primary)]">{primarySender.name}</span>
          {primarySender.email && (
            <span className="text-[var(--text-muted)]">{primarySender.email}</span>
          )}
          <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
          <span className="tabular-nums text-[var(--text-muted)]">{thread.lastMessageTimestamp}</span>
        </div>
      </header>

      {/* 2. Elevated Floating Glass Action Dock (Archive · Snooze · Reply) */}
      <div className="sticky top-0 z-10 glass-panel rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleArchive}
            disabled={isArchiving}
            title="Archive Thread (E)"
          >
            <Archive className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <span>Archive</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleSnooze}
            disabled={isSnoozing}
            title="Snooze Thread (S)"
          >
            <Clock className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <span>Snooze</span>
          </Button>
        </div>

        {!isReplyOpen && (
          <Button
            variant="obsidian"
            size="sm"
            onClick={() => setIsReplyOpen(true)}
            className="px-5"
          >
            <Reply className="h-3.5 w-3.5" />
            <span>Reply</span>
          </Button>
        )}
      </div>

      {/* Confirmation Banner */}
      {isSentSuccess && (
        <div className="flex items-center gap-2 rounded-2xl bg-[var(--status-success-subtle)] border border-[var(--status-success-border)] px-4 py-3 text-xs text-[var(--status-success)]">
          <CheckCircle className="h-4 w-4 shrink-0" />
          <span className="font-medium">Reply sent. Thread archived.</span>
        </div>
      )}

      {/* 3. Calm 1-Line Summary Bar (Full Details & Relationship Context Collapsed by Default) */}
      {summary && (
        <div className="glass-card rounded-2xl px-4 py-3 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)] shrink-0" />
              <p className="text-xs text-[var(--text-primary)] truncate">
                {summary.executiveBrief}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowContextDrawer((v) => !v)}
              aria-expanded={showContextDrawer}
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline shrink-0 cursor-pointer focus-ring rounded-full px-2 py-0.5"
            >
              {showContextDrawer ? "Hide details" : "Details"}
            </button>
          </div>

          {showContextDrawer && (
            <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3">
              <AISummaryBanner
                summary={summary}
                onReanalyze={handleReanalyze}
                isReanalyzing={isReanalyzing}
              />
              <RelationshipContextCard threadId={thread.id} />
            </div>
          )}
        </div>
      )}

      {/* Event Suggestion Banner */}
      {detectedEvent && (
        <EventSuggestionBanner
          event={detectedEvent}
          onDismiss={() => setIsEventDismissed(true)}
        />
      )}

      {/* Reply Composer */}
      {isReplyOpen && !isSentSuccess && (
        <AIDraftComposer threadId={thread.id} onSentSuccess={handleSentSuccess} />
      )}

      {/* 4. Conversation Timeline */}
      <section className="space-y-3 pt-1">
        <div className="flex items-center justify-between pb-1.5 border-b border-[var(--border-subtle)]">
          <span className="text-[11px] font-medium text-[var(--text-muted)]">
            Messages ({thread.messages.length})
          </span>
        </div>

        <div className="space-y-3">
          {thread.messages.map((msg, idx) => {
            const defaultOpen = idx === lastIndex;
            const isExpanded = expandedMessages[msg.id] ?? defaultOpen;
            return (
              <article
                key={msg.id}
                className="glass-card rounded-2xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleMessage(msg.id, defaultOpen)}
                  aria-expanded={isExpanded}
                  className="flex w-full items-center justify-between p-4 text-left hover:bg-[var(--bg-surface-hover)] transition-colors duration-150 focus-ring cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--text-primary)] border border-[var(--border-subtle)] shrink-0 overflow-hidden">
                      {msg.sender.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={msg.sender.avatarUrl}
                          alt={msg.sender.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        msg.sender.name.charAt(0) || (
                          <User className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                        )
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2">
                        <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          {msg.sender.name}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)] truncate">
                          {msg.sender.email}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] tabular-nums text-[var(--text-muted)] shrink-0">
                    <span>{msg.timestamp}</span>
                    {isExpanded ? (
                      <ChevronUp className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" />
                    )}
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-5 pb-5 pt-3 border-t border-[var(--border-subtle)] space-y-4">
                    <div className="text-[13px] text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap max-w-[72ch]">
                      {msg.bodyText}
                    </div>

                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                        <span className="text-[11px] font-medium text-[var(--text-muted)]">
                          Attachments ({msg.attachments.length})
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {msg.attachments.map((att, attIdx) => (
                            <div
                              key={attIdx}
                              className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 px-3 py-2 text-xs text-[var(--text-primary)]"
                            >
                              <FileText className="h-3.5 w-3.5 text-[var(--accent-primary)] shrink-0" />
                              <div>
                                <p className="font-medium text-xs leading-tight">{att.name}</p>
                                <p className="text-[11px] text-[var(--text-muted)]">{att.size}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
