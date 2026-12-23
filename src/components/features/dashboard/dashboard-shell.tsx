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
      {/* Crisp Architectural Studio Grid + Subtle Restrained Theme Depth */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0 opacity-[0.38]"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(10, 11, 14, 0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(10, 11, 14, 0.045) 1px, transparent 1px)",
            backgroundSize: "56px 56px",
          }}
        />
        <div
          className="absolute -top-40 right-[10%] h-[30rem] w-[30rem] rounded-full blur-3xl opacity-70"
          style={{ background: "var(--mesh-1)" }}
        />
        <div
          className="absolute bottom-[-12rem] left-[22%] h-[28rem] w-[28rem] rounded-full blur-3xl opacity-55"
          style={{ background: "var(--mesh-2)" }}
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
