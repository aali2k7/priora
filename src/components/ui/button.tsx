import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | "primary"
    | "obsidian"
    | "secondary"
    | "outline"
    | "ghost"
    | "danger"
    | "ai"
    | "ai-sparkle";
  size?: "sm" | "md" | "lg" | "icon";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "lusion-pill focus-ring disabled:opacity-50 disabled:pointer-events-none cursor-pointer select-none whitespace-nowrap",
          size === "sm" && "min-h-8 px-3.5 text-xs gap-1.5",
          size === "md" && "min-h-9 px-4 text-xs gap-2",
          size === "lg" && "min-h-10 px-5 text-sm gap-2",
          size === "icon" && "h-9 w-9 p-0",
          variant === "primary" &&
            "bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white border border-transparent shadow-xs",
          variant === "obsidian" &&
            "bg-[var(--accent-obsidian)] hover:bg-[var(--accent-obsidian-hover)] text-white border border-transparent shadow-xs",
          variant === "secondary" &&
            "bg-[var(--bg-surface-hover)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-active)] border border-[var(--border-subtle)] hover:border-[var(--border-hover)]",
          variant === "outline" &&
            "border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] hover:border-[var(--border-hover)]",
          variant === "ghost" &&
            "bg-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] font-medium",
          variant === "danger" &&
            "bg-[var(--status-urgent-subtle)] text-[var(--status-urgent)] border border-[var(--status-urgent-border)] hover:opacity-90",
          (variant === "ai" || variant === "ai-sparkle") &&
            "bg-[var(--status-ai-subtle)] text-[var(--status-ai)] border border-[var(--status-ai-border)] hover:opacity-90 font-medium",
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
