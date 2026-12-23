"use client";

import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Send,
  Calendar,
  Clock,
  ChevronDown,
  Check,
  Globe,
} from "lucide-react";

export interface ScheduledTimeOption {
  label: string;
  sublabel: string;
  getUtcDate: () => Date;
}

export function getSmartSchedulePresets(): ScheduledTimeOption[] {
  const now = new Date();

  const tomorrowMorning = new Date(now);
  tomorrowMorning.setDate(tomorrowMorning.getDate() + 1);
  tomorrowMorning.setHours(8, 0, 0, 0);

  const tomorrowAfternoon = new Date(now);
  tomorrowAfternoon.setDate(tomorrowAfternoon.getDate() + 1);
  tomorrowAfternoon.setHours(13, 0, 0, 0);

  const nextMonday = new Date(now);
  const dayOfWeek = nextMonday.getDay();
  const daysUntilMonday = dayOfWeek === 0 ? 1 : 8 - dayOfWeek;
  nextMonday.setDate(nextMonday.getDate() + daysUntilMonday);
  nextMonday.setHours(8, 0, 0, 0);

  const formatSublabel = (d: Date) =>
    d.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });

  return [
    {
      label: "Tomorrow morning",
      sublabel: formatSublabel(tomorrowMorning),
      getUtcDate: () => tomorrowMorning,
    },
    {
      label: "Tomorrow afternoon",
      sublabel: formatSublabel(tomorrowAfternoon),
      getUtcDate: () => tomorrowAfternoon,
    },
    {
      label: "Monday morning",
      sublabel: formatSublabel(nextMonday),
      getUtcDate: () => nextMonday,
    },
  ];
}

function buildFutureScheduleTarget(
  customDate: string,
  customTime: string
): { targetDate?: Date; formattedTime?: string; error?: string } {
  if (!customDate || !customTime) {
    return { error: "Please select both a valid date and time." };
  }

  const [year, month, day] = customDate.split("-").map(Number);
  const [hours, minutes] = customTime.split(":").map(Number);
  const targetDate = new Date(year, month - 1, day, hours, minutes, 0, 0);

  if (targetDate.getTime() <= Date.now() + 60 * 1000) {
    return { error: "Scheduled time must be at least 1 minute in the future." };
  }

  const formattedTime = targetDate.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

  return { targetDate, formattedTime };
}

interface SplitSendButtonProps {
  onSendNow: () => void;
  onScheduleSend: (scheduledAt: Date, formattedTime: string, timezone: string) => void;
  isSending?: boolean;
  disabled?: boolean;
  sendLabel?: string;
  className?: string;
}

export function SplitSendButton({
  onSendNow,
  onScheduleSend,
  isSending = false,
  disabled = false,
  sendLabel = "Send Email",
  className = "",
}: SplitSendButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [presets, setPresets] = useState<ScheduledTimeOption[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [customDate, setCustomDate] = useState("");
  const [customTime, setCustomTime] = useState("08:00");
  const [customError, setCustomError] = useState<string | null>(null);

  const userTimezone =
    typeof Intl !== "undefined"
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : "UTC";

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const handleToggleOpen = () => {
    if (disabled || isSending) return;
    setPresets(getSmartSchedulePresets());
    setIsOpen((prev) => !prev);
  };

  const handleOpenCustomModal = () => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    setCustomDate(tomorrow);
    setCustomError(null);
    setIsOpen(false);
    setIsCustomModalOpen(true);
  };

  const handlePresetSelect = (preset: ScheduledTimeOption) => {
    const targetDate = preset.getUtcDate();
    setIsOpen(false);
    onScheduleSend(targetDate, preset.sublabel, userTimezone);
  };

  const handleCustomConfirm = () => {
    setCustomError(null);
    const result = buildFutureScheduleTarget(customDate, customTime);
    if (result.error || !result.targetDate || !result.formattedTime) {
      setCustomError(result.error || "Please select a valid future date and time.");
      return;
    }

    setIsCustomModalOpen(false);
    onScheduleSend(result.targetDate, result.formattedTime, userTimezone);
  };

  return (
    <div className={`relative inline-flex items-center ${className}`} ref={dropdownRef}>
      {/* Primary Send Pill */}
      <button
        type="button"
        onClick={onSendNow}
        disabled={disabled || isSending}
        className="inline-flex min-h-8 items-center gap-1.5 rounded-l-full bg-[var(--accent-primary)] px-4 text-xs font-semibold text-white transition-all hover:bg-[var(--accent-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50 focus-ring cursor-pointer"
      >
        <Send className="h-3 w-3" />
        <span>{sendLabel}</span>
      </button>

      {/* Dropdown Trigger */}
      <button
        type="button"
        onClick={handleToggleOpen}
        disabled={disabled || isSending}
        aria-label="Schedule send options"
        aria-expanded={isOpen}
        className="inline-flex min-h-8 items-center justify-center rounded-r-full border-l border-white/20 bg-[var(--accent-primary)] px-2.5 text-white transition-all hover:bg-[var(--accent-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50 focus-ring cursor-pointer"
      >
        <ChevronDown className="h-3.5 w-3.5" />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="glass-panel absolute right-0 bottom-full mb-2 z-50 w-64 rounded-2xl p-1.5 animate-enter">
          <div className="px-2.5 py-1.5 border-b border-[var(--border-subtle)] mb-1 flex items-center justify-between">
            <span className="text-[11px] font-medium text-[var(--text-muted)]">
              Schedule Send
            </span>
            <span className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
              <Globe className="h-2.5 w-2.5" />
              <span className="truncate max-w-[90px]">{userTimezone}</span>
            </span>
          </div>

          <div className="space-y-0.5">
            {presets.map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handlePresetSelect(p)}
                className="w-full flex items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs transition-colors hover:bg-[var(--bg-surface-hover)] cursor-pointer focus-ring"
              >
                <div>
                  <p className="font-medium text-[var(--text-primary)]">{p.label}</p>
                  <p className="text-[11px] text-[var(--text-secondary)]">{p.sublabel}</p>
                </div>
                <Clock className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />
              </button>
            ))}
          </div>

          <div className="my-1 border-t border-[var(--border-subtle)]" />

          <button
            type="button"
            onClick={handleOpenCustomModal}
            className="w-full flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-xs text-[var(--accent-primary)] font-semibold hover:bg-[var(--bg-surface-hover)] cursor-pointer focus-ring"
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>Custom date & time...</span>
          </button>
        </div>
      )}

      {/* Custom Schedule Dialog */}
      <Dialog
        isOpen={isCustomModalOpen}
        onClose={() => setIsCustomModalOpen(false)}
        title="Schedule Send"
        description={`Local timezone: ${userTimezone}`}
      >
        <div className="space-y-4">
          {customError && (
            <div className="rounded-xl border border-[var(--status-urgent-border)] bg-[var(--status-urgent-subtle)] p-2.5 text-xs text-[var(--status-urgent)]">
              {customError}
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Date
              </label>
              <Input
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Time
              </label>
              <Input
                type="time"
                value={customTime}
                onChange={(e) => setCustomTime(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsCustomModalOpen(false)}
              type="button"
            >
              Cancel
            </Button>
            <Button
              variant="obsidian"
              size="sm"
              onClick={handleCustomConfirm}
              type="button"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Confirm Schedule</span>
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
