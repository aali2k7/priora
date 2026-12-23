"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Inbox,
  Sparkles,
  Settings,
  ChevronLeft,
  ChevronRight,
  Menu,
  PenSquare,
  Clock,
  TrendingUp,
  Zap,
  X,
} from "lucide-react";

interface SidebarNavContentProps {
  urgentCount?: number;
  onOpenCompose?: () => void;
}

function SidebarNavContent({ urgentCount = 0, onOpenCompose }: SidebarNavContentProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentView = searchParams.get("view") || "inbox";
  const [isCollapsed, setIsCollapsed] = React.useState(false);
  const [isMobileOpen, setIsMobileOpen] = React.useState(false);

  const navSections = [
    {
      group: "Workspace",
      items: [
        {
          label: "Overview",
          href: "/dashboard",
          icon: LayoutDashboard,
          isActive: pathname === "/dashboard",
        },
        {
          label: "Inbox",
          href: "/inbox?view=inbox",
          icon: Inbox,
          isActive: pathname === "/inbox" && currentView === "inbox",
        },
        {
          label: "Focused",
          href: "/inbox?view=focused",
          icon: Sparkles,
          isActive: pathname === "/inbox" && currentView === "focused",
          badge: urgentCount > 0 ? urgentCount : undefined,
        },
        {
          label: "Insights",
          href: "/insights",
          icon: TrendingUp,
          isActive: pathname === "/insights",
        },
      ],
    },
    {
      group: "Tools",
      items: [
        {
          label: "Scheduled",
          href: "/inbox?view=scheduled",
          icon: Clock,
          isActive: pathname === "/inbox" && currentView === "scheduled",
        },
        {
          label: "Automation",
          href: "/automation",
          icon: Zap,
          isActive: pathname === "/automation",
        },
        {
          label: "Settings",
          href: "/settings",
          icon: Settings,
          isActive: pathname === "/settings",
        },
      ],
    },
  ];

  return (
    <>
      {/* Mobile Menu Trigger */}
      <div className="lg:hidden fixed bottom-5 right-5 z-40">
        <button
          type="button"
          onClick={() => setIsMobileOpen((prev) => !prev)}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent-obsidian)] text-white shadow-[var(--shadow-elevation)] focus-ring cursor-pointer transition-transform active:scale-95"
          aria-label="Toggle navigation menu"
          aria-expanded={isMobileOpen}
        >
          {isMobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {isMobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-slate-950/20 backdrop-blur-xs"
          onClick={() => setIsMobileOpen(false)}
        >
          <div
            className="w-64 h-full glass-panel p-5 space-y-6 animate-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <Link
                href="/dashboard"
                onClick={() => setIsMobileOpen(false)}
                className="flex items-center gap-2"
              >
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-primary)]" />
                <span className="text-sm font-semibold tracking-[0.14em] text-[var(--text-primary)]">
                  PRIORA
                </span>
              </Link>
              {onOpenCompose && (
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileOpen(false);
                    onOpenCompose();
                  }}
                  aria-label="Compose email"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--accent-primary)] cursor-pointer focus-ring"
                >
                  <PenSquare className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <nav className="space-y-5" aria-label="Primary navigation">
              {navSections.map((section) => (
                <div key={section.group} className="space-y-1">
                  <div className="px-2.5 text-[11px] font-medium tracking-wide text-[var(--text-muted)]">
                    {section.group}
                  </div>
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.label}
                        href={item.href}
                        onClick={() => setIsMobileOpen(false)}
                        className={cn(
                          "flex items-center gap-2.5 rounded-full px-3 py-2 text-xs transition-colors",
                          item.isActive
                            ? "bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] border border-[var(--accent-primary-border)] font-semibold"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] border border-transparent"
                        )}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span className="flex-1 truncate">{item.label}</span>
                        {item.isActive && (
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)] shrink-0"
                          />
                        )}
                      </Link>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Desktop Architectural Frosted Sidebar */}
      <aside
        className={cn(
          "glass-chrome flex flex-col border-r border-[var(--border-subtle)] transition-[width] duration-200 z-30",
          isCollapsed ? "w-16" : "w-56",
          "hidden lg:flex shrink-0 min-h-screen select-none"
        )}
      >
        {/* Minimal Brand Wordmark + Subtle Compose Icon */}
        <div className="flex h-14 items-center justify-between px-4 border-b border-[var(--border-subtle)]/70">
          {!isCollapsed ? (
            <div className="flex items-center gap-2.5">
              <Link href="/dashboard" className="flex items-center gap-2 group focus-ring rounded-full pr-1">
                <span className="h-2 w-2 rounded-full bg-[var(--accent-primary)] transition-transform group-hover:scale-125" />
                <span className="text-[13px] font-semibold tracking-[0.16em] text-[var(--text-primary)]">
                  PRIORA
                </span>
              </Link>
              {onOpenCompose && (
                <button
                  type="button"
                  onClick={onOpenCompose}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--accent-primary)] focus-ring transition-colors cursor-pointer"
                  title="Compose (C)"
                  aria-label="Compose new email"
                >
                  <PenSquare className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ) : (
            <Link
              href="/dashboard"
              className="mx-auto flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] focus-ring"
              title="Priora"
              aria-label="Priora overview"
            >
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-primary)]" />
            </Link>
          )}

          {!isCollapsed && (
            <button
              type="button"
              onClick={() => setIsCollapsed(true)}
              className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] focus-ring transition-colors cursor-pointer"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Collapsed Expand & Compose Icons */}
        {isCollapsed && (
          <div className="flex flex-col items-center gap-1.5 pt-3">
            {onOpenCompose && (
              <button
                type="button"
                onClick={onOpenCompose}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--accent-primary)] focus-ring transition-colors cursor-pointer"
                title="Compose (C)"
                aria-label="Compose new email"
              >
                <PenSquare className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsCollapsed(false)}
              className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] focus-ring transition-colors cursor-pointer"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 py-4 px-3 space-y-6 overflow-y-auto custom-scrollbar" aria-label="Primary navigation">
          {navSections.map((section, sIdx) => (
            <div key={section.group} className="space-y-1">
              {!isCollapsed && (
                <div className="px-3 pb-1 text-[11px] font-medium tracking-wide text-[var(--text-muted)]">
                  {section.group}
                </div>
              )}
              {isCollapsed && sIdx > 0 && (
                <div className="my-2 border-t border-[var(--border-subtle)]" />
              )}

              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.isActive;

                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-2.5 rounded-full px-3 py-2 text-[13px] transition-all group focus-ring border",
                        isActive
                          ? "bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] border-[var(--accent-primary-border)] font-semibold shadow-[var(--shadow-subtle)]"
                          : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] font-normal",
                        isCollapsed && "justify-center px-0"
                      )}
                      title={isCollapsed ? item.label : undefined}
                      aria-current={isActive ? "page" : undefined}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0 transition-colors",
                          isActive
                            ? "text-[var(--accent-primary)]"
                            : "text-[var(--text-muted)] group-hover:text-[var(--text-primary)]"
                        )}
                      />
                      {!isCollapsed && <span className="flex-1 truncate">{item.label}</span>}
                      {!isCollapsed && typeof item.badge === "number" && (
                        <span className="text-[11px] font-semibold tabular-nums px-1.5 py-0.2 rounded-full bg-[var(--status-urgent-subtle)] text-[var(--status-urgent)] border border-[var(--status-urgent-border)]">
                          {item.badge}
                        </span>
                      )}
                      {!isCollapsed && isActive && typeof item.badge !== "number" && (
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)] shrink-0"
                        />
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}

export function SidebarNav(props: SidebarNavContentProps) {
  return (
    <Suspense
      fallback={
        <aside className="glass-chrome w-56 hidden lg:flex border-r border-[var(--border-subtle)] min-h-screen" />
      }
    >
      <SidebarNavContent {...props} />
    </Suspense>
  );
}
