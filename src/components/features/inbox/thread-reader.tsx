"use client";

import React from "react";
import dynamic from "next/dynamic";
import { EmailThread } from "@/types/email";
import { AISummary } from "@/types/ai";
import type { DetectedEventInfo } from "./event-suggestion-banner";
import { Button } from "@/components/ui/button";
import { Archive, Clock, ChevronDown, ChevronUp, User, CheckCircle, FileText, Reply, Sparkles } from "lucide-react";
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
  const [summary, setSummary] = React.useState<AISummary | null>(() => getCachedSummary(thread.id));
  const [isReanalyzing, setIsReanalyzing] = React.useState(false);
  const [isReplyOpen, setIsReplyOpen] = React.useState(!!autoOpenReply);
  const [expandedMessages, setExpandedMessages] = React.useState<Record<string, boolean>>({
    [thread.messages[thread.messages.length - 1]?.id || ""]: true,
  });
  const [isArchiving, setIsArchiving] = React.useState(false);
  const [isSnoozing, setIsSnoozing] = React.useState(false);
  const [isSentSuccess, setIsSentSuccess] = React.useState(false);
  const [isEventDismissed, setIsEventDismissed] = React.useState(false);
  const [showContextDrawer, setShowContextDrawer] = React.useState(false);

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

      const formatted = requestedDates || `${start.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} • 2:00 PM – 2:30 PM`;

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

  React.useEffect(() => {
    let ignore = false;

    // 1. Instant check: If thread already has persisted AI summary from PostgreSQL, use it & sync cache
    if (thread.analyzedAt && (thread.aiSummary || thread.executiveBrief)) {
      const summaryData: AISummary = {
        threadId: thread.id,
        executiveBrief: thread.executiveBrief || thread.aiSummary || "AI Analysis completed.",
        bulletPoints: [thread.snippet || "Conversation details available in history."],
        urgencyScore: thread.urgencyScore ?? undefined,
        importanceScore: thread.importanceScore ?? undefined,
        actionRequired: thread.actionRequired ?? undefined,
        analyzedAt: thread.analyzedAt,
      };
      setSummary(summaryData);
      setCachedSummary(thread.id, summaryData);
      return; // Skip redundant API call
    }

    // 2. Client cache check: If present in browser localStorage, use it immediately
    const cached = getCachedSummary(thread.id);
    if (cached && (cached.executiveBrief || cached.bulletPoints?.length)) {
      setSummary(cached);
      return; // Skip redundant API call
    }

    // 3. Only fetch from API if thread has not yet been analyzed
    async function fetchSummary() {
      try {
        const res = await fetch(`/api/ai/summary?threadId=${encodeURIComponent(thread.id)}`);
        if (res.ok && !ignore) {
          const data = await res.json();
          if (data.summary) {
            setSummary(data.summary);
            setCachedSummary(thread.id, data.summary);
            return;
          }
        }
      } catch (err) {
        console.warn("[ThreadReader] Failed to fetch summary from API:", err);
      }

      if (!ignore) {
        setSummary({
          threadId: thread.id,
          executiveBrief: "Analysis pending",
          bulletPoints: ["This thread is queued for AI analysis."],
          analyzedAt: undefined,
        });
      }
    }

    fetchSummary();

    return () => {
      ignore = true;
    };
  }, [thread.id, thread.analyzedAt, thread.aiSummary, thread.executiveBrief]);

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
          setSummary(data.summary);
          setCachedSummary(thread.id, data.summary);
          onThreadUpdated();
        }
      }
    } catch (err) {
      console.error("[ThreadReader] Error re-analyzing with Gemini:", err);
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

  const toggleMessage = (id: string) => {
    setExpandedMessages((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSentSuccess = () => {
    setIsSentSuccess(true);
    setTimeout(() => {
      onThreadUpdated();
    }, 1200);
  };

  const primarySender = thread.participants[0] || { name: "Sender", email: "" };

  return (
    <div className="flex flex-col h-full p-5 md:p-7 overflow-y-auto custom-scrollbar space-y-5">
      {/* 1. Subject & Sender Header */}
      <div className="space-y-1">
        <h1 className="text-lg font-semibold text-[var(--text-primary)] leading-snug tracking-tight">
          {thread.subject}
        </h1>
        <p className="text-xs text-[var(--text-secondary)]">
          {primarySender.name} {primarySender.email ? `· ${primarySender.email}` : ""} · {thread.lastMessageTimestamp}
        </p>
      </div>

      {/* 2. Separate Elevated Action Dock (Archive · Snooze · Reply) */}
      <div className="glass-panel rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleArchive}
            disabled={isArchiving}
            title="Archive Thread (E)"
            className="rounded-full px-3.5"
          >
            <Archive className="h-3.5 w-3.5 mr-1.5 text-[var(--text-muted)]" />
            <span>Archive</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleSnooze}
            disabled={isSnoozing}
            title="Snooze Thread (S)"
            className="rounded-full px-3.5"
          >
            <Clock className="h-3.5 w-3.5 mr-1.5 text-[var(--text-muted)]" />
            <span>Snooze</span>
          </Button>
        </div>

        {!isReplyOpen && (
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsReplyOpen(true)}
            className="rounded-full px-5"
          >
            <Reply className="h-3.5 w-3.5 mr-1.5" />
            <span>Reply</span>
          </Button>
        )}
      </div>

      {/* Confirmation Banner */}
      {isSentSuccess && (
        <div className="flex items-center space-x-2 rounded-2xl bg-[var(--status-success-subtle)] border border-[var(--status-success-border)] p-3 text-xs text-[var(--status-success)]">
          <CheckCircle className="h-4 w-4 shrink-0" />
          <span className="font-medium">Reply sent. Thread archived.</span>
        </div>
      )}

      {/* 3. Calm 1-Line Summary Pill (Full Brief & Relationship Context Collapsed by Default) */}
      {summary && (
        <div className="glass-card rounded-2xl px-4 py-3 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center space-x-2.5 min-w-0">
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)] shrink-0" />
              <p className="text-xs text-[var(--text-primary)] truncate">
                {summary.executiveBrief}
              </p>
            </div>
            <button
              onClick={() => setShowContextDrawer((v) => !v)}
              className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline shrink-0 cursor-pointer"
            >
              {showContextDrawer ? "Hide details" : "Details"}
            </button>
          </div>

          {showContextDrawer && (
            <div className="pt-2 border-t border-[var(--border-subtle)] space-y-3">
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

      {/* Event Suggestion Banner if meeting/event detected */}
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

      {/* 4. Conversation History (Clean Timeline with Thin Separators) */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between pb-1 border-b border-[var(--border-subtle)]">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Conversation History ({thread.messages.length})
          </span>
        </div>

        <div className="space-y-2.5">
          {thread.messages.map((msg) => {
            const isExpanded = expandedMessages[msg.id];
            return (
              <div
                key={msg.id}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden"
              >
                {/* Message Header */}
                <button
                  onClick={() => toggleMessage(msg.id)}
                  className="flex w-full items-center justify-between p-3.5 text-left hover:bg-[var(--bg-surface-hover)] transition-colors duration-150 focus-ring cursor-pointer"
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--bg-canvas)] text-[11px] font-semibold text-[var(--text-primary)] border border-[var(--border-subtle)] shrink-0">
                      {msg.sender.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={msg.sender.avatarUrl} alt={msg.sender.name} className="h-full w-full object-cover rounded-full" />
                      ) : (
                        msg.sender.name.charAt(0) || <User className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          {msg.sender.name}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)] truncate">
                          &lt;{msg.sender.email}&gt;
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 text-[11px] text-[var(--text-muted)] shrink-0">
                    <span>{msg.timestamp}</span>
                    {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </div>
                </button>

                {/* Message Body & Attachments */}
                {isExpanded && (
                  <div className="p-3.5 pt-2 border-t border-[var(--border-subtle)] space-y-3">
                    <div className="text-xs text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap font-sans">
                      {msg.bodyText}
                    </div>

                    {/* Attachments */}
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
                        <span className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                          Attachments ({msg.attachments.length})
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {msg.attachments.map((att, idx) => (
                            <div
                              key={idx}
                              className="flex items-center space-x-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-xs text-[var(--text-primary)]"
                            >
                              <FileText className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                              <div>
                                <p className="font-medium text-[11px]">{att.name}</p>
                                <p className="text-[10px] text-[var(--text-muted)]">{att.size}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
