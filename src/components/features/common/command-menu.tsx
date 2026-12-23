"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "@/components/ui/dialog";
import { Search, PenSquare, LayoutDashboard, Inbox, Sparkles, Settings, Reply, ArrowRight } from "lucide-react";
import { ShortcutKey } from "@/components/ui/shortcut-key";

interface CommandMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCompose?: () => void;
}

export function CommandMenu({ isOpen, onClose, onOpenCompose }: CommandMenuProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");

  const actions = [
    {
      id: "act_compose",
      title: "Compose New Email",
      subtitle: "Write and send a new message",
      icon: PenSquare,
      shortcut: ["C"],
      action: () => {
        if (onOpenCompose) onOpenCompose();
      },
    },
    {
      id: "nav_dashboard",
      title: "Overview",
      subtitle: "Priority attention and waiting-on queue",
      icon: LayoutDashboard,
      shortcut: ["G", "O"],
      action: () => router.push("/dashboard"),
    },
    {
      id: "nav_inbox",
      title: "Open Inbox",
      subtitle: "Browse active conversations",
      icon: Inbox,
      shortcut: ["G", "I"],
      action: () => router.push("/inbox?view=inbox"),
    },
    {
      id: "nav_focused",
      title: "Open Focused",
      subtitle: "Messages requiring your decision or reply",
      icon: Sparkles,
      shortcut: ["G", "F"],
      action: () => router.push("/inbox?view=focused"),
    },
    {
      id: "nav_settings",
      title: "Settings",
      subtitle: "Themes, glass intensity, and account preferences",
      icon: Settings,
      shortcut: ["G", "S"],
      action: () => router.push("/settings"),
    },
    {
      id: "act_quick_reply",
      title: "Quick Reply",
      subtitle: "Open composer on active thread",
      icon: Reply,
      shortcut: ["R"],
      action: () => router.push("/inbox?action=reply"),
    },
  ];

  const q = query.trim().toLowerCase();
  const filteredActions = q
    ? actions.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.subtitle.toLowerCase().includes(q)
      )
    : actions;

  const handleSelect = (actFn: () => void) => {
    actFn();
    setQuery("");
    onClose();
  };

  return (
    <Dialog isOpen={isOpen} onClose={onClose} title="Command Palette">
      <div className="space-y-3">
        {/* Search Input Pill */}
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to view or run a command..."
            className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-9 pr-4 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] hover:border-[var(--border-hover)] focus-ring transition-colors"
            autoFocus
          />
        </div>

        {/* Action List */}
        <div className="space-y-1 max-h-64 overflow-y-auto custom-scrollbar pt-1">
          {filteredActions.length === 0 ? (
            <p className="py-8 text-center text-xs text-[var(--text-muted)]">
              No matching commands.
            </p>
          ) : (
            filteredActions.map((act) => {
              const Icon = act.icon;
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => handleSelect(act.action)}
                  className="flex w-full items-center justify-between rounded-2xl p-2.5 text-left hover:bg-[var(--bg-surface-hover)] border border-transparent hover:border-[var(--border-subtle)] transition-all focus-ring group cursor-pointer"
                >
                  <div className="flex items-center space-x-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-secondary)] group-hover:text-[var(--accent-primary)] group-hover:border-[var(--accent-primary-border)] transition-colors">
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[var(--text-primary)]">{act.title}</p>
                      <p className="text-[11px] text-[var(--text-secondary)]">{act.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-1">
                    {act.shortcut.map((k) => (
                      <ShortcutKey key={k}>{k}</ShortcutKey>
                    ))}
                    <ArrowRight className="h-3 w-3 text-[var(--text-muted)] ml-1 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Keyboard Footer */}
        <div className="flex items-center justify-between pt-2.5 border-t border-[var(--border-subtle)] text-[11px] text-[var(--text-muted)]">
          <span>
            Press <ShortcutKey>C</ShortcutKey> anytime to compose
          </span>
          <span>
            <ShortcutKey>ESC</ShortcutKey> to close
          </span>
        </div>
      </div>
    </Dialog>
  );
}
