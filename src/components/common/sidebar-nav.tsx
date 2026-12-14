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
          isActive: pathname === "/dashboard" || pathname === "/briefing",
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
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white shadow-lg focus-ring cursor-pointer"
          aria-label="Toggle Navigation Menu"
        >
          <Menu className="h-4 w-4" />
        </button>
      </div>

      {/* Mobile Drawer */}
      {isMobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/20 backdrop-blur-xs"
          onClick={() => setIsMobileOpen(false)}
        >
          <div
            className="w-64 h-full glass-panel p-4 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                Priora
              </span>
              <button
                onClick={() => setIsMobileOpen(false)}
                className="text-xs text-[var(--text-muted)]"
              >
                Close
              </button>
            </div>
            {onOpenCompose && (
              <button
                onClick={() => {
                  setIsMobileOpen(false);
                  onOpenCompose();
                }}
                className="flex w-full items-center justify-center space-x-2 rounded-full bg-[var(--accent-primary)] text-white py-2 text-xs font-medium"
              >
                <PenSquare className="h-3.5 w-3.5" />
                <span>New Message</span>
              </button>
            )}
            <nav className="space-y-4">
              {navSections.map((section) => (
                <div key={section.group} className="space-y-1">
                  <div className="px-2 text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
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
                          "flex items-center space-x-2.5 rounded-xl px-3 py-2 text-xs transition-colors",
                          item.isActive
                            ? "bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] font-semibold"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)]"
                        )}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Desktop Frosted Glass Sidebar */}
      <aside
        className={cn(
          "flex flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] backdrop-blur-xl transition-all duration-200 z-30",
          isCollapsed ? "w-16" : "w-52",
          "hidden lg:flex shrink-0 min-h-screen select-none"
        )}
      >
        {/* Minimal Brand Header */}
        <div className="flex h-14 items-center justify-between px-4">
          {!isCollapsed ? (
            <Link href="/dashboard" className="flex items-center space-x-2.5">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white font-semibold text-xs shadow-xs">
                P
              </div>
              <span className="text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
                Priora
              </span>
            </Link>
          ) : (
            <div className="mx-auto flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white font-semibold text-xs shadow-xs">
              P
            </div>
          )}

          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex h-6 w-6 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] focus-ring transition-colors cursor-pointer"
            title={isCollapsed ? "Expand" : "Collapse"}
          >
            {isCollapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Clean Pill Compose Button */}
        {onOpenCompose && (
          <div className="px-3 pb-3">
            <button
              onClick={onOpenCompose}
              className={cn(
                "flex w-full items-center justify-center space-x-2 rounded-full bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white py-2 text-xs font-medium shadow-xs transition-all cursor-pointer focus-ring",
                isCollapsed && "px-0"
              )}
              title="New Message (C)"
            >
              <PenSquare className="h-3.5 w-3.5 shrink-0" />
              {!isCollapsed && <span>New Message</span>}
            </button>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 py-2 px-3 space-y-5 overflow-y-auto custom-scrollbar">
          {navSections.map((section, sIdx) => (
            <div key={section.group} className="space-y-1">
              {!isCollapsed && (
                <div className="px-2.5 pb-1 text-[10px] font-medium tracking-wider text-[var(--text-muted)] uppercase">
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
                        "flex items-center space-x-2.5 rounded-xl px-2.5 py-2 text-[13px] transition-all group",
                        isActive
                          ? "bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] font-semibold"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] font-normal",
                        isCollapsed && "justify-center px-0"
                      )}
                      title={isCollapsed ? item.label : undefined}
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
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-full bg-[var(--status-urgent-subtle)] text-[var(--status-urgent)]">
                          {item.badge}
                        </span>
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
        <aside className="w-52 hidden lg:flex border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] min-h-screen" />
      }
    >
      <SidebarNavContent {...props} />
    </Suspense>
  );
}
