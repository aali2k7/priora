"use client";

import React, { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ShortcutKey } from "@/components/ui/shortcut-key";
import { EmailService } from "@/lib/email-service";
import { SplitSendButton } from "./scheduled-send-popover";
import {
  Sparkles,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface ComposeModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTo?: string;
  initialSubject?: string;
  initialBody?: string;
  onSentSuccess?: () => void;
}

interface ComposeFormInnerProps {
  onClose: () => void;
  initialTo: string;
  initialSubject: string;
  initialBody: string;
  onSentSuccess?: () => void;
}

function ComposeFormInner({
  onClose,
  initialTo,
  initialSubject,
  initialBody,
  onSentSuccess,
}: ComposeFormInnerProps) {
  const [to, setTo] = useState(initialTo);
  const [showCc, setShowCc] = useState(false);
  const [cc, setCc] = useState("");
  const [subject, setSubject] = useState(initialSubject);
  const [bodyText, setBodyText] = useState(initialBody);

  const [isSending, setIsSending] = useState(false);
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [aiPrompt, setAiPrompt] = useState("");
  const [showAiPrompt, setShowAiPrompt] = useState(false);

  const handleSend = async () => {
    setErrorMessage(null);

    const trimmedTo = to.trim();
    const trimmedBody = bodyText.trim();

    if (!trimmedTo) {
      setErrorMessage("Please specify at least one recipient email address.");
      return;
    }

    if (!trimmedBody) {
      setErrorMessage("Please enter email body text before sending.");
      return;
    }

    setIsSending(true);

    try {
      const result = await EmailService.sendNewEmail({
        to: trimmedTo,
        subject: subject.trim() || "(No Subject)",
        bodyText: trimmedBody,
        cc: cc.trim() || undefined,
      });

      if (!result.success) {
        setErrorMessage(
          result.error ||
            "Failed to send email. Please check your Gmail connection and permissions."
        );
        setIsSending(false);
        return;
      }

      setSuccessMessage("Email sent from your Gmail account.");
      setIsSending(false);

      setTimeout(() => {
        if (onSentSuccess) onSentSuccess();
        onClose();
      }, 1200);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Unexpected error sending email";
      setErrorMessage(msg);
      setIsSending(false);
    }
  };

  const handleScheduleSend = async (
    scheduledAt: Date,
    formattedTime: string,
    timezone: string
  ) => {
    setErrorMessage(null);

    const trimmedTo = to.trim();
    const trimmedBody = bodyText.trim();

    if (!trimmedTo) {
      setErrorMessage("Please specify at least one recipient email address.");
      return;
    }

    if (!trimmedBody) {
      setErrorMessage("Please enter email body text before scheduling.");
      return;
    }

    setIsSending(true);

    try {
      const result = await EmailService.scheduleEmail({
        to: trimmedTo,
        subject: subject.trim() || "(No Subject)",
        bodyText: trimmedBody,
        cc: cc.trim() || undefined,
        scheduledAt: scheduledAt.toISOString(),
        userTimezone: timezone,
        userFormattedTime: formattedTime,
      });

      if (!result.success) {
        setErrorMessage(
          result.error || "Failed to schedule email. Please check your connection."
        );
        setIsSending(false);
        return;
      }

      setSuccessMessage(`Email scheduled for ${formattedTime} (${timezone}).`);
      setIsSending(false);

      setTimeout(() => {
        if (onSentSuccess) onSentSuccess();
        onClose();
      }, 1500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error scheduling email";
      setErrorMessage(msg);
      setIsSending(false);
    }
  };

  const handleAiDraft = async (tone: "concise" | "formal" | "friendly") => {
    setIsAiGenerating(true);
    setErrorMessage(null);

    try {
      const instruction =
        aiPrompt.trim() ||
        subject.trim() ||
        bodyText.trim() ||
        "Compose a new email";
      const res = await fetch("/api/ai/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instruction,
          recipient: to.trim() || undefined,
          subject: subject.trim() || undefined,
          tone,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.draft?.draftText) {
        setBodyText(data.draft.draftText);
        setShowAiPrompt(false);
        return;
      }

      setErrorMessage(
        data.error || "Failed to generate draft. Please try again."
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Draft generation error occurred";
      console.warn("[ComposeModal] Draft error:", err);
      setErrorMessage(msg);
    } finally {
      setIsAiGenerating(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
      e.preventDefault();
      void handleSend();
    }
  };

  return (
    <div className="space-y-3.5" onKeyDown={handleKeyDown}>
      {errorMessage && (
        <div className="flex items-start gap-2 rounded-xl border border-[var(--status-urgent-border)] bg-[var(--status-urgent-subtle)] p-3 text-xs text-[var(--status-urgent)]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="flex-1">
            <p className="font-semibold">Unable to send</p>
            <p className="mt-0.5 text-[11px] leading-relaxed opacity-90">{errorMessage}</p>
          </div>
        </div>
      )}

      {successMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--status-success-border)] bg-[var(--status-success-subtle)] p-3 text-xs text-[var(--status-success)]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span className="font-medium">{successMessage}</span>
        </div>
      )}

      {/* Recipients & Subject */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <label className="w-14 text-xs font-medium text-[var(--text-secondary)]">To</label>
          <div className="flex-1">
            <Input
              type="email"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              placeholder="recipient@example.com"
              autoFocus
            />
          </div>
          <button
            type="button"
            onClick={() => setShowCc((v) => !v)}
            className="cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] focus-ring transition-colors"
          >
            {showCc ? "Hide Cc" : "Cc"}
          </button>
        </div>

        {showCc && (
          <div className="flex items-center gap-2">
            <label className="w-14 text-xs font-medium text-[var(--text-secondary)]">Cc</label>
            <div className="flex-1">
              <Input
                type="email"
                value={cc}
                onChange={(e) => setCc(e.target.value)}
                placeholder="colleague@example.com"
              />
            </div>
          </div>
        )}

        <div className="flex items-center gap-2">
          <label className="w-14 text-xs font-medium text-[var(--text-secondary)]">Subject</label>
          <div className="flex-1">
            <Input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject line"
            />
          </div>
        </div>
      </div>

      {/* Draft Assist Toolbar */}
      <div className="space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowAiPrompt((v) => !v)}
            className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)] hover:underline focus-ring rounded-full px-1.5"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Draft help</span>
            {showAiPrompt ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>

          <div className="flex items-center gap-1">
            {(["concise", "formal", "friendly"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => void handleAiDraft(t)}
                disabled={isAiGenerating}
                className="cursor-pointer rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[11px] font-medium capitalize text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--text-primary)] disabled:opacity-50 focus-ring"
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {showAiPrompt && (
          <div className="flex items-center gap-2 pt-1">
            <Input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Describe the email you want to send..."
              className="h-8 flex-1"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  e.stopPropagation();
                  void handleAiDraft("concise");
                }
              }}
            />
            <Button
              size="sm"
              variant="obsidian"
              onClick={() => void handleAiDraft("concise")}
              disabled={isAiGenerating}
              type="button"
            >
              {isAiGenerating ? <RefreshCw className="h-3 w-3 animate-spin" /> : "Draft"}
            </Button>
          </div>
        )}
      </div>

      {/* Body */}
      <Textarea
        value={bodyText}
        onChange={(e) => setBodyText(e.target.value)}
        placeholder={isAiGenerating ? "Drafting message..." : "Write your message..."}
        disabled={isAiGenerating}
        className={`min-h-[160px] text-[13px] ${
          isAiGenerating ? "opacity-50 animate-pulse" : "opacity-100"
        }`}
      />

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
        <div className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
          <ShortcutKey>⌘</ShortcutKey>
          <ShortcutKey>Enter</ShortcutKey>
          <span>to send</span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isSending}
            type="button"
          >
            Cancel
          </Button>

          <SplitSendButton
            onSendNow={handleSend}
            onScheduleSend={handleScheduleSend}
            isSending={isSending}
            disabled={isSending || !!successMessage}
            sendLabel={isSending ? "Sending..." : "Send"}
          />
        </div>
      </div>
    </div>
  );
}

export function ComposeModal({
  isOpen,
  onClose,
  initialTo = "",
  initialSubject = "",
  initialBody = "",
  onSentSuccess,
}: ComposeModalProps) {
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="New Message"
      description="Send directly through your connected Gmail account."
    >
      {isOpen && (
        <ComposeFormInner
          key={`${initialTo}|${initialSubject}|${initialBody}`}
          onClose={onClose}
          initialTo={initialTo}
          initialSubject={initialSubject}
          initialBody={initialBody}
          onSentSuccess={onSentSuccess}
        />
      )}
    </Dialog>
  );
}
