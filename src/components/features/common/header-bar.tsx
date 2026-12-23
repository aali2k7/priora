"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, RefreshCw, User, LogOut } from "lucide-react";
import { MOCK_EXECUTIVE_USER } from "@/lib/mock-data";
import { authClient, useSession } from "@/lib/auth-client";
import { clearClientCache } from "@/lib/client-cache";
import { ShortcutKey } from "@/components/ui/shortcut-key";

interface HeaderBarProps {
  onOpenCommandMenu?: () => void;
}

function HeaderBarContent({ onOpenCommandMenu }: HeaderBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentView = searchParams.get("view");
  const [isSyncing, setIsSyncing] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const { data: session } = useSession();

  const activeUser = session?.user
    ? {
        name: session.user.name || MOCK_EXECUTIVE_USER.name,
        email: session.user.email || MOCK_EXECUTIVE_USER.email,
        avatarUrl: session.user.image || MOCK_EXECUTIVE_USER.avatarUrl,
      }
    : MOCK_EXECUTIVE_USER;

  useEffect(() => {
    if (!isUserMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsUserMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [isUserMenuOpen]);

  let pageTitle = "Overview";
  if (pathname === "/dashboard") {
    pageTitle = "Overview";
  } else if (pathname === "/inbox") {
    if (currentView === "focused") pageTitle = "Focused";
    else if (currentView === "archived") pageTitle = "Archived";
    else if (currentView === "scheduled") pageTitle = "Scheduled";
    else pageTitle = "Inbox";
  } else if (pathname === "/automation") {
    pageTitle = "Automation";
  } else if (pathname === "/insights") {
    pageTitle = "Insights";
  } else if (pathname === "/settings") {
    pageTitle = "Settings";
  }

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch("/api/gmail/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force: true }),
      });
      if (res.ok) {
        window.dispatchEvent(new CustomEvent("priora-email-synced"));
      }
    } catch (err) {
      console.error("Sync error:", err);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSignOut = async () => {
    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem("priora-demo-session");
        clearClientCache();
      }
      await authClient.signOut();
    } catch (err) {
      console.error("Sign out error:", err);
    } finally {
      router.push("/login");
    }
  };

  return (
    <header className="glass-chrome sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[var(--border-subtle)] px-5 md:px-7 select-none">
      <div className="flex items-center gap-2.5 shrink-0">
        <h1 className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
          {pageTitle}
        </h1>
      </div>

      {/* Minimal Pill ⌘K Search */}
      <div className="flex-1 max-w-xs sm:max-w-sm mx-4">
        <button
          type="button"
          onClick={onOpenCommandMenu}
          aria-label="Open command search"
          className="flex h-8 w-full items-center justify-between rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-xs text-[var(--text-muted)] hover:border-[var(--border-hover)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-secondary)] focus-ring cursor-pointer transition-colors"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="h-3.5 w-3.5 text-[var(--text-muted)] shrink-0" />
            <span className="truncate">Search commands...</span>
          </span>
          <ShortcutKey className="rounded-full px-1.5 py-0 text-[10px] ml-2">⌘K</ShortcutKey>
        </button>
      </div>

      {/* Minimal Right Controls */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={handleManualSync}
          disabled={isSyncing}
          className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:border-[var(--border-hover)] hover:text-[var(--text-primary)] focus-ring cursor-pointer transition-colors disabled:opacity-60"
          title="Sync Inbox"
          aria-label="Sync Inbox"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin text-[var(--accent-primary)]" : ""}`}
          />
        </button>

        <div className="relative" ref={userMenuRef}>
          <button
            type="button"
            onClick={() => setIsUserMenuOpen((prev) => !prev)}
            aria-expanded={isUserMenuOpen}
            aria-haspopup="menu"
            className="flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1 pl-1 pr-2.5 hover:bg-[var(--bg-surface-hover)] hover:border-[var(--border-hover)] focus-ring transition-colors cursor-pointer"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] text-xs font-semibold overflow-hidden shrink-0 border border-[var(--accent-primary-border)]">
              {activeUser.avatarUrl ? (
                <Image
                  src={activeUser.avatarUrl}
                  alt={activeUser.name}
                  width={24}
                  height={24}
                  unoptimized
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-3 w-3" />
              )}
            </div>
            <span className="hidden sm:inline text-xs font-medium text-[var(--text-primary)]">
              {activeUser.name.split(" ")[0]}
            </span>
          </button>

          {isUserMenuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-56 glass-panel rounded-2xl p-1.5 z-50 animate-enter"
            >
              <div className="px-3 py-2 border-b border-[var(--border-subtle)]">
                <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                  {activeUser.name}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] truncate">
                  {activeUser.email}
                </p>
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={handleSignOut}
                className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[var(--status-urgent)] hover:bg-[var(--status-urgent-subtle)] transition-colors cursor-pointer focus-ring"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export function HeaderBar(props: HeaderBarProps) {
  return (
    <Suspense
      fallback={<header className="glass-chrome h-14 border-b border-[var(--border-subtle)]" />}
    >
      <HeaderBarContent {...props} />
    </Suspense>
  );
}
