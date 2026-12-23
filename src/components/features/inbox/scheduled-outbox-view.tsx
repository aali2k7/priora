"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Clock,
  Calendar,
  RefreshCw,
  XCircle,
  AlertCircle,
  CheckCircle2,
  Edit2,
  Play,
  Globe,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export interface ScheduledEmailItem {
  id: string;
  userId: string;
  accountId: string;
  threadId?: string | null;
  toEmails: string[];
  toNames?: string[];
  ccEmails?: string[];
  bccEmails?: string[];
  subject: string;
  bodyTextEncrypted: string;
  scheduledAt: string;
  userTimezone: string;
  userFormattedTime?: string | null;
  status: "DRAFT" | "SCHEDULED" | "SENDING" | "SENT" | "FAILED" | "CANCELLED";
  idempotencyKey: string;
  attempts: number;
  maxAttempts: number;
  lastErrorMessage?: string | null;
  sentAt?: string | null;
  cancelledAt?: string | null;
  createdAt: string;
  account?: {
    email: string;
  };
}

export function ScheduledOutboxView() {
  const [items, setItems] = useState<ScheduledEmailItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<
    "ALL" | "SCHEDULED" | "SENT" | "FAILED" | "CANCELLED"
  >("SCHEDULED");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [reschedulingItem, setReschedulingItem] = useState<ScheduledEmailItem | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("08:00");
  const [isSubmittingReschedule, setIsSubmittingReschedule] = useState(false);

  const loadScheduled = useCallback(async () => {
    try {
      const res = await fetch("/api/gmail/schedule");
      if (res.ok) {
        const data = await res.json();
        if (data.data) {
          setItems(data.data);
        }
      } else {
        setErrorMessage("Failed to load scheduled emails.");
      }
    } catch (err) {
      console.error("[ScheduledOutboxView] Error fetching:", err);
      setErrorMessage("Network error fetching scheduled emails.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      try {
        const res = await fetch("/api/gmail/schedule");
        if (cancelled) return;
        if (res.ok) {
          const data = await res.json();
          if (data.data) {
            setItems(data.data);
          }
        } else {
          setErrorMessage("Failed to load scheduled emails.");
        }
      } catch (err) {
        if (!cancelled) {
          console.error("[ScheduledOutboxView] Error fetching:", err);
          setErrorMessage("Network error fetching scheduled emails.");
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }
    void init();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleRefresh = () => {
    setIsLoading(true);
    setErrorMessage(null);
    void loadScheduled();
  };

  const handleCancel = async (id: string) => {
    setErrorMessage(null);
    try {
      const res = await fetch("/api/gmail/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel", scheduledId: id }),
      });
      if (res.ok) {
        setSuccessMessage("Scheduled email cancelled.");
        await loadScheduled();
      } else {
        const data = await res.json();
        setErrorMessage(data.error || "Failed to cancel email.");
      }
    } catch {
      setErrorMessage("Error cancelling email.");
    }
  };

  const handleProcessDueNow = async () => {
    setIsProcessing(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/gmail/schedule/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workerId: "manual_trigger" }),
      });
      if (res.ok) {
        const data = await res.json();
        setSuccessMessage(`Processed due queue: ${data.data.processedCount} email(s) evaluated.`);
        await loadScheduled();
      }
    } catch {
      setErrorMessage("Failed to trigger queue processing.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleOpenReschedule = (item: ScheduledEmailItem) => {
    setReschedulingItem(item);
    const d = new Date(item.scheduledAt);
    setRescheduleDate(d.toISOString().split("T")[0]);
    const hours = String(d.getHours()).padStart(2, "0");
    const mins = String(d.getMinutes()).padStart(2, "0");
    setRescheduleTime(`${hours}:${mins}`);
  };

  const handleConfirmReschedule = async () => {
    if (!reschedulingItem || !rescheduleDate || !rescheduleTime) return;

    setIsSubmittingReschedule(true);
    setErrorMessage(null);

    const [year, month, day] = rescheduleDate.split("-").map(Number);
    const [hours, mins] = rescheduleTime.split(":").map(Number);
    const targetDate = new Date(year, month - 1, day, hours, mins, 0);

    if (targetDate.getTime() <= Date.now()) {
      setErrorMessage("New scheduled time must be in the future.");
      setIsSubmittingReschedule(false);
      return;
    }

    const formattedTime = targetDate.toLocaleDateString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });

    try {
      const res = await fetch("/api/gmail/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reschedule",
          scheduledId: reschedulingItem.id,
          newScheduledAt: targetDate.toISOString(),
          userFormattedTime: formattedTime,
        }),
      });

      if (res.ok) {
        setSuccessMessage(`Email rescheduled for ${formattedTime}.`);
        setReschedulingItem(null);
        await loadScheduled();
      } else {
        const data = await res.json();
        setErrorMessage(data.error || "Failed to reschedule.");
      }
    } catch {
      setErrorMessage("Error rescheduling email.");
    } finally {
      setIsSubmittingReschedule(false);
    }
  };

  const filteredItems = items.filter((item) => {
    if (activeFilter === "ALL") return true;
    return item.status === activeFilter;
  });

  const scheduledCount = items.filter((i) => i.status === "SCHEDULED").length;

  const statusPillClass = (status: ScheduledEmailItem["status"]) => {
    if (status === "SCHEDULED") {
      return "bg-[var(--status-action-subtle)] text-[var(--status-action)] border-[var(--status-action-border)]";
    }
    if (status === "SENDING") {
      return "bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary-border)]";
    }
    if (status === "SENT") {
      return "bg-[var(--status-success-subtle)] text-[var(--status-success)] border-[var(--status-success-border)]";
    }
    if (status === "FAILED") {
      return "bg-[var(--status-urgent-subtle)] text-[var(--status-urgent)] border-[var(--status-urgent-border)]";
    }
    return "bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-subtle)]";
  };

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto flex flex-col h-full overflow-y-auto custom-scrollbar space-y-6 animate-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-2xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              Scheduled Outbox
            </h2>
            <span className="rounded-full bg-[var(--accent-primary-subtle)] border border-[var(--accent-primary-border)] px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-[var(--accent-primary)]">
              {scheduledCount} queued
            </span>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Messages waiting to send at their scheduled time.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} disabled={isLoading}>
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </Button>

          <Button
            variant="obsidian"
            size="sm"
            onClick={handleProcessDueNow}
            disabled={isProcessing}
          >
            <Play className={`h-3.5 w-3.5 ${isProcessing ? "animate-spin" : ""}`} />
            <span>Send Due Now</span>
          </Button>
        </div>
      </div>

      {/* Feedback Alerts */}
      {errorMessage && (
        <div className="flex items-center gap-2 rounded-2xl border border-[var(--status-urgent-border)] bg-[var(--status-urgent-subtle)] px-4 py-3 text-xs text-[var(--status-urgent)]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="flex items-center gap-2 rounded-2xl border border-[var(--status-success-border)] bg-[var(--status-success-subtle)] px-4 py-3 text-xs text-[var(--status-success)]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Glass Filter Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto custom-scrollbar pb-0.5">
        {(
          [
            { id: "SCHEDULED", label: "Scheduled" },
            { id: "ALL", label: "All Items" },
            { id: "SENT", label: "Sent" },
            { id: "FAILED", label: "Failed" },
            { id: "CANCELLED", label: "Cancelled" },
          ] as const
        ).map((tab) => {
          const count = items.filter((i) => (tab.id === "ALL" ? true : i.status === tab.id)).length;
          const isSelected = activeFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveFilter(tab.id)}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs tabular-nums transition-colors cursor-pointer shrink-0 focus-ring border ${
                isSelected
                  ? "bg-[var(--accent-primary-subtle)] border-[var(--accent-primary-border)] font-semibold text-[var(--accent-primary)]"
                  : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span>{tab.label}</span>
              <span className="text-[11px] opacity-75">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="space-y-3 pb-6">
        {isLoading && items.length === 0 ? (
          <div className="glass-card rounded-2xl py-16 text-center text-xs text-[var(--text-muted)] space-y-2">
            <RefreshCw className="h-5 w-5 animate-spin mx-auto text-[var(--accent-primary)]" />
            <p>Loading scheduled emails...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="glass-card rounded-3xl py-16 px-6 text-center space-y-2 relative">
            <span aria-hidden="true" className="crosshair-mark absolute top-4 left-4 opacity-20" />
            <span aria-hidden="true" className="crosshair-mark absolute bottom-4 right-4 opacity-20" />
            <Clock className="h-7 w-7 text-[var(--text-muted)] mx-auto" />
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              No {activeFilter.toLowerCase()} emails
            </p>
            <p className="text-xs text-[var(--text-secondary)] max-w-xs mx-auto">
              Emails scheduled from Compose or Reply appear here until delivery.
            </p>
          </div>
        ) : (
          filteredItems.map((item) => (
            <article
              key={item.id}
              className="glass-card rounded-2xl p-5 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-[var(--border-subtle)] pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold tracking-tight ${statusPillClass(
                      item.status
                    )}`}
                  >
                    {item.status.charAt(0) + item.status.slice(1).toLowerCase()}
                  </span>

                  <span className="flex items-center gap-1 text-xs text-[var(--text-primary)] font-medium tabular-nums">
                    <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    <span>
                      {item.userFormattedTime || new Date(item.scheduledAt).toLocaleString()}
                    </span>
                  </span>

                  <span className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                    <Globe className="h-3 w-3" />
                    <span>{item.userTimezone}</span>
                  </span>
                </div>

                {item.status === "SCHEDULED" && (
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenReschedule(item)}
                    >
                      <Edit2 className="h-3 w-3" />
                      <span>Reschedule</span>
                    </Button>

                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleCancel(item.id)}
                    >
                      <XCircle className="h-3 w-3" />
                      <span>Cancel</span>
                    </Button>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-medium text-[var(--text-muted)]">To</span>
                  <span className="text-[var(--text-secondary)]">
                    {(item.toEmails as string[]).join(", ")}
                  </span>
                </div>

                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {item.subject}
                </h3>

                <p className="text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed bg-[var(--bg-canvas)]/70 p-3 rounded-xl border border-[var(--border-subtle)]">
                  {item.bodyTextEncrypted}
                </p>
              </div>

              {item.status === "FAILED" && item.lastErrorMessage && (
                <div className="rounded-xl border border-[var(--status-urgent-border)] bg-[var(--status-urgent-subtle)] p-3 text-xs text-[var(--status-urgent)]">
                  <p className="font-semibold">Delivery failed</p>
                  <p className="opacity-90 mt-0.5">{item.lastErrorMessage}</p>
                </div>
              )}
            </article>
          ))
        )}
      </div>

      {/* Reschedule Dialog */}
      <Dialog
        isOpen={!!reschedulingItem}
        onClose={() => setReschedulingItem(null)}
        title="Reschedule Email"
        description="Choose a new date and time for delivery."
      >
        <div className="space-y-4">
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                New Date
              </label>
              <Input
                type="date"
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                New Time
              </label>
              <Input
                type="time"
                value={rescheduleTime}
                onChange={(e) => setRescheduleTime(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <Button variant="outline" size="sm" onClick={() => setReschedulingItem(null)}>
              Cancel
            </Button>
            <Button
              variant="obsidian"
              size="sm"
              onClick={handleConfirmReschedule}
              disabled={isSubmittingReschedule}
            >
              {isSubmittingReschedule ? "Saving..." : "Save Schedule"}
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
