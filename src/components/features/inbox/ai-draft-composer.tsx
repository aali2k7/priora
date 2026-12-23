"use client";

import React from "react";
import { AIDraftResponse, ToneModifier } from "@/types/ai";
import { Textarea } from "@/components/ui/textarea";
import { ShortcutKey } from "@/components/ui/shortcut-key";
import { RefreshCw, AlertCircle, CheckCircle2, Calendar } from "lucide-react";
import { EmailService } from "@/lib/email-service";
import { SplitSendButton } from "./scheduled-send-popover";

interface AIDraftComposerProps {
  threadId: string;
  onSentSuccess: () => void;
}

export function AIDraftComposer({
  threadId,
  onSentSuccess,
}: AIDraftComposerProps) {
  const [draftsByTone, setDraftsByTone] = React.useState<Record<string, AIDraftResponse>>({});
  const [draftText, setDraftText] = React.useState("");
  const [activeTone, setActiveTone] = React.useState<ToneModifier>("concise");
  const [loadedKey, setLoadedKey] = React.useState<string>("");
  const [isSending, setIsSending] = React.useState(false);
  const [archiveAfterSend, setArchiveAfterSend] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);
  const [isFetchingAvailability, setIsFetchingAvailability] = React.useState(false);

  const cacheKey = `${threadId}_${activeTone}`;
  const draft = draftsByTone[cacheKey] ?? null;
  const isLoading = isFetchingAvailability || (!draft && loadedKey !== cacheKey);

  React.useEffect(() => {
    if (draftsByTone[cacheKey]) {
      return;
    }

    let isMounted = true;

    async function fetchDraft() {
      try {
        const streamRes = await fetch("/api/ai/draft/stream", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ threadId, tone: activeTone }),
        });

        if (streamRes.ok && streamRes.body) {
          const reader = streamRes.body.getReader();
          const decoder = new TextDecoder();
          let streamed = "";
          let buffer = "";
          if (isMounted) {
            setLoadedKey(cacheKey);
            setDraftText("");
          }

          while (true) {
            const { done, value } = await reader.read();
            if (done || !isMounted) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() || "";

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed.startsWith("data:")) continue;
              try {
                const payload = JSON.parse(trimmed.slice(5).trim());
                if (typeof payload.token === "string") {
                  streamed += payload.token;
                  if (isMounted) setDraftText(streamed);
                }
              } catch {
                // ignore partial frame
              }
            }
          }

          if (streamed.trim() && isMounted) {
            const finalDraft: AIDraftResponse = {
              threadId,
              intentStrategy: `Drafted ${activeTone} reply`,
              draftText: streamed.trim(),
              suggestedTone: activeTone,
              lastUpdated: "Just now",
            };
            setDraftText(finalDraft.draftText);
            setDraftsByTone((prev) => ({ ...prev, [cacheKey]: finalDraft }));
            return;
          }
        }

        const res = await fetch(
          `/api/ai/draft?threadId=${encodeURIComponent(threadId)}&tone=${encodeURIComponent(activeTone)}`
        );
        if (res.ok) {
          const data = await res.json();
          if (data.draft && isMounted) {
            setDraftText(data.draft.draftText);
            setDraftsByTone((prev) => ({ ...prev, [cacheKey]: data.draft }));
            setLoadedKey(cacheKey);
            return;
          }
        }
      } catch (err) {
        console.warn("[AIDraftComposer] Stream/fetch failed, using fallback:", err);
      }

      if (isMounted) {
        const fallbackDraft: AIDraftResponse = {
          threadId,
          intentStrategy: `${activeTone} reply template`,
          draftText:
            "Hi,\n\nThank you for reaching out. I have reviewed the details and will follow up shortly.\n\nBest regards,\nAali",
          suggestedTone: activeTone,
          lastUpdated: "Just now",
        };
        setDraftText(fallbackDraft.draftText);
        setDraftsByTone((prev) => ({ ...prev, [cacheKey]: fallbackDraft }));
        setLoadedKey(cacheKey);
      }
    }

    void fetchDraft();

    return () => {
      isMounted = false;
    };
  }, [threadId, activeTone, cacheKey, draftsByTone]);

  const handleToneSelect = (tone: ToneModifier) => {
    setActiveTone(tone);
    setErrorMessage(null);
    const nextKey = `${threadId}_${tone}`;
    if (draftsByTone[nextKey]) {
      setDraftText(draftsByTone[nextKey].draftText);
      setLoadedKey(nextKey);
    }
  };

  const handleProposeAvailability = async () => {
    setIsFetchingAvailability(true);
    setErrorMessage(null);
    setActiveTone("request_call");

    try {
      const calRes = await fetch("/api/calendar/availability?durationMinutes=30&maxSlots=3");
      const calData = await calRes.json().catch(() => ({}));
      const slots = calData.slots || [];

      const res = await fetch("/api/ai/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          threadId,
          tone: "request_call",
          instruction: "Propose meeting availability based on real calendar slots.",
          availabilitySlots: slots,
        }),
      });

      const data = await res.json().catch(() => ({}));
      const nextKey = `${threadId}_request_call`;
      if (res.ok && data.draft?.draftText) {
        setDraftsByTone((prev) => ({ ...prev, [nextKey]: data.draft }));
        setDraftText(data.draft.draftText);
        setLoadedKey(nextKey);
      } else {
        const slotText =
          slots.length > 0
            ? slots.map((s: { formattedLocal: string }) => `- ${s.formattedLocal}`).join("\n")
            : "- Tomorrow at 10:00 AM - 10:30 AM\n- Thursday at 2:00 PM - 2:30 PM";

        const text = `Hi,\n\nI would be glad to connect. Here are a few times I am currently free:\n\n${slotText}\n\nPlease let me know if any of these work for you.\n\nBest regards,`;
        setDraftText(text);
        setLoadedKey(nextKey);
      }
    } catch (err: unknown) {
      console.warn("[AIDraftComposer] Availability draft error:", err);
      setErrorMessage("Could not load calendar availability.");
    } finally {
      setIsFetchingAvailability(false);
    }
  };

  const handleSend = async () => {
    if (!draftText.trim()) return;
    setErrorMessage(null);
    setIsSending(true);

    try {
      const result = await EmailService.sendReply(
        threadId,
        draftText.trim(),
        archiveAfterSend
      );

      if (!result.success) {
        setErrorMessage(
          result.error ||
            "Failed to send reply. Please check your Gmail connection or re-authenticate."
        );
        setIsSending(false);
        return;
      }

      setIsSending(false);
      onSentSuccess();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error sending reply";
      setErrorMessage(msg);
      setIsSending(false);
    }
  };

  const handleScheduleReply = async (
    scheduledAt: Date,
    formattedTime: string,
    timezone: string
  ) => {
    if (!draftText.trim()) return;
    setErrorMessage(null);
    setIsSending(true);

    try {
      const result = await EmailService.scheduleEmail({
        threadId,
        to: "recipient",
        subject: "Re: Thread",
        bodyText: draftText.trim(),
        scheduledAt: scheduledAt.toISOString(),
        userTimezone: timezone,
        userFormattedTime: formattedTime,
      });

      if (!result.success) {
        setErrorMessage(
          result.error || "Failed to schedule reply. Please try again."
        );
        setIsSending(false);
        return;
      }

      setSuccessMessage(`Reply scheduled for ${formattedTime}.`);
      setIsSending(false);
      setTimeout(() => {
        onSentSuccess();
      }, 1500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error scheduling reply";
      setErrorMessage(msg);
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      void handleSend();
    }
  };

  return (
    <div
      className="glass-card rounded-2xl p-4 md:p-5 space-y-3.5 animate-enter"
      onKeyDown={handleKeyDown}
    >
      {errorMessage && (
        <div className="flex items-start gap-2 rounded-xl border border-[var(--status-urgent-border)] bg-[var(--status-urgent-subtle)] p-3 text-xs text-[var(--status-urgent)]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="flex-1">
            <p className="font-semibold">Failed to send reply</p>
            <p className="mt-0.5 text-[11px] leading-relaxed opacity-90">
              {errorMessage}
            </p>
          </div>
        </div>
      )}

      {successMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--status-success-border)] bg-[var(--status-success-subtle)] p-3 text-xs text-[var(--status-success)]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span className="font-medium">{successMessage}</span>
        </div>
      )}

      {/* Header & Tone Pills */}
      <div className="flex flex-col justify-between gap-2.5 border-b border-[var(--border-subtle)] pb-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2 min-h-[22px]">
          <span className="text-xs font-semibold text-[var(--text-primary)]">
            Reply Draft
          </span>
          {isLoading ? (
            <span className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
              <RefreshCw className="h-3 w-3 animate-spin text-[var(--accent-primary)]" />
              <span>Drafting {activeTone}...</span>
            </span>
          ) : draft ? (
            <span className="max-w-xs truncate text-[11px] text-[var(--text-muted)]">
              {draft.intentStrategy}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: "concise", label: "Concise" },
            { id: "formal", label: "Formal" },
            { id: "direct_refusal", label: "Decline" },
            { id: "request_call", label: "Call" },
          ].map((t) => {
            const isSelected = activeTone === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleToneSelect(t.id as ToneModifier)}
                className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] transition-colors border focus-ring ${
                  isSelected
                    ? "border-[var(--accent-primary-border)] bg-[var(--accent-primary-subtle)] font-semibold text-[var(--accent-primary)]"
                    : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
                }`}
              >
                {t.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={handleProposeAvailability}
            title="Insert free meeting times from Google Calendar"
            className="flex items-center gap-1 cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium text-[var(--accent-primary)] border border-[var(--accent-primary-border)] bg-[var(--accent-primary-subtle)]/70 hover:bg-[var(--accent-primary-subtle)] transition-colors focus-ring"
          >
            <Calendar className="h-3 w-3" />
            <span>Propose Times</span>
          </button>
        </div>
      </div>

      {/* Editor */}
      <Textarea
        value={draftText}
        onChange={(e) => setDraftText(e.target.value)}
        placeholder={isLoading ? "Preparing draft..." : "Write your reply..."}
        disabled={isLoading}
        className={`min-h-[120px] text-[13px] leading-relaxed ${
          isLoading ? "opacity-50 animate-pulse" : "opacity-100"
        }`}
      />

      {/* Footer Toolbar */}
      <div className="flex flex-col justify-between gap-2.5 pt-1 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
            <ShortcutKey>⌘</ShortcutKey>
            <ShortcutKey>Enter</ShortcutKey>
            <span>to send</span>
          </div>

          <label className="flex cursor-pointer items-center gap-1.5 text-xs text-[var(--text-secondary)] select-none">
            <input
              type="checkbox"
              checked={archiveAfterSend}
              onChange={(e) => setArchiveAfterSend(e.target.checked)}
              className="h-3.5 w-3.5 cursor-pointer rounded border-[var(--border-subtle)] accent-[var(--accent-primary)]"
            />
            <span>Archive on send</span>
          </label>
        </div>

        <SplitSendButton
          onSendNow={handleSend}
          onScheduleSend={handleScheduleReply}
          isSending={isSending}
          disabled={isSending || isLoading || !draftText.trim() || !!successMessage}
          sendLabel={archiveAfterSend ? "Send & Archive" : "Send Reply"}
        />
      </div>
    </div>
  );
}
