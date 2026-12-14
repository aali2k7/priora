import React, { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Priora Admin — Owner Console",
  description: "Standalone owner-only console for Neon PostgreSQL monitoring and account management.",
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen text-[var(--text-primary)] antialiased">
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5 md:px-8">
          <div className="flex items-center space-x-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white shadow-xs">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight">Priora Admin</span>
            <span className="rounded-full bg-[var(--status-ai-subtle)] border border-[var(--status-ai-border)] px-2.5 py-0.5 text-[10px] font-medium text-[var(--status-ai)]">
              Owner Only
            </span>
          </div>

          <Link
            href="/dashboard"
            className="inline-flex items-center space-x-1.5 rounded-full glass-panel px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Workspace</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 md:px-8 py-8">{children}</main>
    </div>
  );
}
