"use client";

import React, { ReactNode } from "react";
import dynamic from "next/dynamic";
import { SidebarNav } from "@/components/features/common/sidebar-nav";
import { HeaderBar } from "@/components/features/common/header-bar";

const CommandMenu = dynamic(
  () => import("@/components/features/common/command-menu").then((m) => m.CommandMenu),
  { ssr: false }
);
const ComposeModal = dynamic(
  () => import("@/components/features/inbox/compose-modal").then((m) => m.ComposeModal),
  { ssr: false }
);

interface DashboardShellProps {
  children: ReactNode;
}

export function DashboardShell({ children }: DashboardShellProps) {
  const [isCommandMenuOpen, setIsCommandMenuOpen] = React.useState(false);
  const [isComposeOpen, setIsComposeOpen] = React.useState(false);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable
      ) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsCommandMenuOpen((prev) => !prev);
      } else if (e.key === "c" || e.key === "C") {
        e.preventDefault();
        setIsComposeOpen(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className="relative flex min-h-screen text-[var(--text-primary)] antialiased">
      {/* Subtle Drifting Ambient Depth Shapes (Live Behind Liquid Glass Surfaces) */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
        <div
          className="animate-orb-drift absolute -top-28 left-[18%] h-[28rem] w-[28rem] rounded-full blur-3xl opacity-80"
          style={{ background: "var(--mesh-1)" }}
        />
        <div
          className="animate-float-slow absolute top-[28%] right-[6%] h-[24rem] w-[24rem] rounded-full blur-3xl opacity-75"
          style={{ background: "var(--mesh-2)" }}
        />
        <div
          className="animate-orb-drift absolute -bottom-28 left-[36%] h-[26rem] w-[26rem] rounded-full blur-3xl opacity-70"
          style={{ background: "var(--mesh-3)" }}
        />
      </div>

      {/* Navigation Sidebar */}
      <SidebarNav onOpenCompose={() => setIsComposeOpen(true)} />

      {/* Main Workspace Column */}
      <div className="flex flex-1 flex-col min-w-0 h-screen overflow-hidden">
        <HeaderBar onOpenCommandMenu={() => setIsCommandMenuOpen(true)} />
        <main className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
          {children}
        </main>
      </div>

      {/* Global Command Menu */}
      <CommandMenu
        isOpen={isCommandMenuOpen}
        onClose={() => setIsCommandMenuOpen(false)}
        onOpenCompose={() => {
          setIsCommandMenuOpen(false);
          setIsComposeOpen(true);
        }}
      />

      {/* Global Compose Modal */}
      <ComposeModal
        isOpen={isComposeOpen}
        onClose={() => setIsComposeOpen(false)}
        onSentSuccess={() => {
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("priora-email-sent"));
          }
        }}
      />
    </div>
  );
}
