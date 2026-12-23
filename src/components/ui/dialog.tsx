"use client";

import * as React from "react";
import { X } from "lucide-react";

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
}

export function Dialog({ isOpen, onClose, title, description, children }: DialogProps) {
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const titleId = React.useId();
  const pressedOutsideRef = React.useRef(false);

  React.useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  const isOutsideRect = (e: React.PointerEvent<HTMLDialogElement>, dialog: HTMLDialogElement) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="priora-dialog"
      {...({ closedby: "any" } as React.DialogHTMLAttributes<HTMLDialogElement>)}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={() => {
        onClose();
      }}
      onPointerDown={(e) => {
        if (dialogRef.current) {
          pressedOutsideRef.current = isOutsideRect(e, dialogRef.current);
        }
      }}
      onPointerUp={(e) => {
        if (dialogRef.current && pressedOutsideRef.current && isOutsideRect(e, dialogRef.current)) {
          onClose();
        }
        pressedOutsideRef.current = false;
      }}
    >
      <div className="glass-panel relative w-full rounded-3xl p-6 text-[var(--text-primary)]">
        <span aria-hidden="true" className="crosshair-mark absolute top-3.5 left-3.5 hidden sm:block opacity-20" />
        <span aria-hidden="true" className="crosshair-mark absolute top-3.5 right-3.5 hidden sm:block opacity-20" />

        <div className="flex items-start justify-between gap-4 pb-3.5 border-b border-[var(--border-subtle)]">
          <div>
            <h1 id={titleId} className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              {title}
            </h1>
            {description && (
              <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-full border border-transparent p-1.5 text-[var(--text-muted)] hover:border-[var(--border-subtle)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] transition-colors focus-ring cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="pt-4">{children}</div>
      </div>
    </dialog>
  );
}
