import React from "react";
import Link from "next/link";
import { ArrowRight, Sparkles, Inbox, TrendingUp } from "lucide-react";
import { Landing3DHero } from "@/components/ui/landing-3d-hero";

export const metadata = {
  title: "Priora — Calm, Intelligent Inbox",
  description: "An Apple-minimal AI Gmail workspace built for clarity and executive focus.",
};

export default function LandingPage() {
  return (
    <div className="relative min-h-screen text-[var(--text-primary)] antialiased overflow-hidden">
      {/* Floating Frosted Glass Navbar */}
      <div className="sticky top-4 z-40 px-4 md:px-8">
        <header className="mx-auto flex h-13 max-w-4xl items-center justify-between rounded-full glass-panel px-5">
          <Link href="/" className="flex items-center space-x-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white font-semibold text-xs shadow-xs">
              P
            </div>
            <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              Priora
            </span>
          </Link>

          <div className="flex items-center space-x-2.5">
            <Link
              href="/login"
              className="rounded-full px-4 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/dashboard"
              className="rounded-full bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] px-4 py-1.5 text-xs font-medium text-white shadow-xs transition-all"
            >
              Open Workspace
            </Link>
          </div>
        </header>
      </div>

      {/* Hero Section with Interactive 3D Liquid Orb */}
      <main className="mx-auto max-w-5xl px-6 pt-16 md:pt-24 pb-24 text-center space-y-16">
        <div className="relative flex flex-col items-center space-y-6 max-w-2xl mx-auto animate-enter">
          <Landing3DHero />

          <div className="inline-flex items-center space-x-1.5 rounded-full bg-[var(--status-ai-subtle)] border border-[var(--status-ai-border)] px-3.5 py-1 text-[11px] font-medium text-[var(--status-ai)]">
            <Sparkles className="h-3 w-3" />
            <span>Intelligent Gmail Assistant</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight text-[var(--text-primary)] leading-[1.06]">
            Clarity in every inbox.
          </h1>

          <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed font-normal">
            Priora reads the noise, surfaces what truly needs your decision today, and drafts thoughtful replies in seconds.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 rounded-full bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] px-7 py-3 text-sm font-medium text-white shadow-xs transition-all"
            >
              <span>Continue with Google</span>
              <ArrowRight className="h-4 w-4" />
            </Link>

            <Link
              href="/dashboard"
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-full glass-panel px-7 py-3 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-all"
            >
              Explore Overview
            </Link>
          </div>
        </div>

        {/* Three Clean Frosted Glass Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-left pt-2">
          <div className="glass-card rounded-3xl p-6 space-y-3 transition-transform duration-300 hover:-translate-y-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]">
              <Inbox className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Focused Triage</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Automatically separates urgent decisions from background newsletters and updates.
            </p>
          </div>

          <div className="glass-card rounded-3xl p-6 space-y-3 transition-transform duration-300 hover:-translate-y-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[var(--status-ai-subtle)] text-[var(--status-ai)]">
              <Sparkles className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Instant Briefs & Drafts</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              One-line thread summaries and context-aware replies ready to review and send.
            </p>
          </div>

          <div className="glass-card rounded-3xl p-6 space-y-3 transition-transform duration-300 hover:-translate-y-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[var(--status-success-subtle)] text-[var(--status-success)]">
              <TrendingUp className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Executive Insights</h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Clear communication velocity, response patterns, and open dependency tracking.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
