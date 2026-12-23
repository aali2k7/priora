import React, { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Priora Admin — Owner Console",
  description: "Standalone owner-only console for Neon PostgreSQL monitoring and account management.",
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative min-h-screen bg-[#F1F2F8] text-[#0A0B0E] antialiased overflow-x-hidden">
      {/* Subtle architectural hairline grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(10,11,14,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(10,11,14,0.035) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-32 right-0 -z-10 h-96 w-96 rounded-full blur-3xl opacity-35"
        style={{ background: "#1638FF" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-0 -left-24 -z-10 h-96 w-96 rounded-full blur-3xl opacity-30"
        style={{ background: "#2EE8E8" }}
      />

      <header className="sticky top-0 z-30 border-b border-[#0A0B0E]/10 bg-[#F1F2F8]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0A0B0E] text-[#B6F527]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold tracking-[-0.02em] text-[#0A0B0E]">
              Priora Admin
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0A0B0E]/12 bg-white/75 px-2.5 py-0.5 text-[11px] font-medium text-[#0A0B0E]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#1638FF]" />
              <span>Owner Console</span>
            </span>
          </div>

          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0B0E] hover:bg-[#1638FF] px-4 py-2 text-xs font-medium text-[#F1F2F8] transition-colors focus-ring"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Workspace</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 md:px-8 py-8 md:py-10">{children}</main>

      <footer className="mx-auto max-w-7xl px-5 md:px-8 pb-8 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-[#0A0B0E]/10 pt-4 text-[11px] text-[#515154]">
          <span>Priora standalone mission control</span>
          <span>Owner verification enforced on every API request</span>
        </div>
      </footer>
    </div>
  );
}
