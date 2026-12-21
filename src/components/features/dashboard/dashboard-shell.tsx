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
      // Don't trigger shortcuts if typing in an input or textarea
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
    <div className="relative flex min-h-screen text-[var(--text-primary)] antialiased transition-colors duration-150">
      {/* Ambient Drifting Pastel Depth Shapes (Visible Through Frosted Glass Cards) */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div
          className="animate-orb-drift absolute -top-24 left-1/4 h-96 w-96 rounded-full blur-3xl opacity-65"
          style={{ background: "var(--mesh-1)" }}
        />
        <div
          className="animate-float-slow absolute top-1/3 right-12 h-80 w-80 rounded-full blur-3xl opacity-60"
          style={{ background: "var(--mesh-2)" }}
        />
        <div
          className="animate-orb-drift absolute -bottom-24 left-1/3 h-96 w-96 rounded-full blur-3xl opacity-55"
          style={{ background: "var(--mesh-3)" }}
        />
      </div>

      {/* Navigation Sidebar (Fixed Width, Visual Separation) */}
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
          // Trigger workspace refresh if in inbox
          if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("priora-email-sent"));
          }
        }}
      />
    </div>
  );
}

