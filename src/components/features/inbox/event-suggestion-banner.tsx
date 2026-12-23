"use client";

import React, { useState } from "react";
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Check,
  ExternalLink,
  X,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export interface DetectedEventInfo {
  title: string;
  startDateTime: string;
  endDateTime: string;
  formattedDate: string;
  location?: string;
  attendees?: string[];
  description?: string;
}

interface EventSuggestionBannerProps {
  event: DetectedEventInfo;
  onDismiss?: () => void;
}

export function EventSuggestionBanner({
  event,
  onDismiss,
}: EventSuggestionBannerProps) {
  const [isOpenModal, setIsOpenModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [createdLink, setCreatedLink] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [title, setTitle] = useState(event.title);
  const [location, setLocation] = useState(event.location || "");

  const handleConfirmAdd = async () => {
    setIsCreating(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/calendar/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          location: location || undefined,
          startDateTime: event.startDateTime,
          endDateTime: event.endDateTime,
          description: event.description || "Created from Priora",
          attendees: event.attendees,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (res.ok && data.data?.success) {
        setCreatedLink(data.data.htmlLink || "https://calendar.google.com");
        setIsOpenModal(false);
      } else {
        setErrorMessage(data.error || "Failed to add event to Google Calendar.");
      }
    } catch {
      setErrorMessage("Error communicating with calendar service.");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <>
      <div className="glass-card rounded-2xl border-[var(--accent-primary-border)] px-4 py-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary-border)] shrink-0">
              <Calendar className="h-4 w-4" />
            </div>

            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold text-[var(--accent-primary)]">
                  Event detected
                </span>
                {createdLink && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-success-subtle)] border border-[var(--status-success-border)] px-2 py-0.5 text-[10px] font-medium text-[var(--status-success)]">
                    <Check className="h-3 w-3" />
                    <span>Added to calendar</span>
                  </span>
                )}
              </div>

              <h4 className="text-xs font-semibold text-[var(--text-primary)] truncate">
                {event.title}
              </h4>

              <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] text-[var(--text-secondary)]">
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3 text-[var(--text-muted)]" />
                  <span>{event.formattedDate}</span>
                </span>

                {event.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-[var(--text-muted)]" />
                    <span className="truncate max-w-xs">{event.location}</span>
                  </span>
                )}

                {event.attendees && event.attendees.length > 0 && (
                  <span className="flex items-center gap-1">
                    <Users className="h-3 w-3 text-[var(--text-muted)]" />
                    <span>{event.attendees.length} attendee(s)</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {createdLink ? (
              <a
                href={createdLink}
                target="_blank"
                rel="noopener noreferrer"
                className="lusion-pill border border-[var(--accent-primary-border)] bg-[var(--accent-primary-subtle)] px-3 py-1.5 text-xs text-[var(--accent-primary)] hover:opacity-90 focus-ring"
              >
                <span>Open Calendar</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsOpenModal(true)}
              >
                <Calendar className="h-3.5 w-3.5" />
                <span>Add to Calendar</span>
              </Button>
            )}

            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss event suggestion"
                className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] cursor-pointer focus-ring"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      <Dialog
        isOpen={isOpenModal}
        onClose={() => setIsOpenModal(false)}
        title="Add to Google Calendar"
        description="Review the event details before saving."
      >
        <div className="space-y-4">
          {errorMessage && (
            <div className="rounded-xl border border-[var(--status-urgent-border)] bg-[var(--status-urgent-subtle)] p-3 text-xs text-[var(--status-urgent)] flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Event Title
              </label>
              <Input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Location or Video Link
              </label>
              <Input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Google Meet or room name"
              />
            </div>

            <div className="rounded-xl bg-[var(--bg-canvas)]/70 p-3 text-xs text-[var(--text-secondary)] space-y-1 border border-[var(--border-subtle)]">
              <p className="font-semibold text-[var(--text-primary)]">Time</p>
              <p>{event.formattedDate}</p>
              {event.attendees && event.attendees.length > 0 && (
                <p className="text-[11px] text-[var(--text-muted)]">
                  Invitees: {event.attendees.join(", ")}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsOpenModal(false)}
              disabled={isCreating}
            >
              Cancel
            </Button>
            <Button
              variant="obsidian"
              size="sm"
              onClick={handleConfirmAdd}
              disabled={isCreating || !title.trim()}
            >
              <Check className="h-3.5 w-3.5" />
              <span>{isCreating ? "Adding..." : "Save Event"}</span>
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
