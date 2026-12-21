"use client";

import React, { ReactNode, useEffect } from "react";
import { useRouter } from "next/navigation";
import { DashboardShell } from "@/components/features/dashboard/dashboard-shell";
import { useSession } from "@/lib/auth-client";
import { Sparkles } from "lucide-react";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  useEffect(() => {
    // If auth check has completed and user is not authenticated, redirect to login page
    if (!isPending && !session) {
      // Allow fallback if demo mode flag is set or redirect to login
      const isDemoMode = typeof window !== "undefined" && localStorage.getItem("priora-demo-session") === "true";
      if (!isDemoMode) {
        router.push("/login");
      }
    }
  }, [session, isPending, router]);

  if (isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <div className="flex flex-col items-center space-y-3 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent-primary-subtle)] border border-[var(--accent-primary-border)] text-[var(--accent-primary)] animate-pulse">
            <Sparkles className="h-5 w-5" />
          </div>
          <p className="text-xs font-medium text-[var(--text-secondary)]">Opening workspace...</p>
        </div>
      </div>
    );
  }

  return <DashboardShell>{children}</DashboardShell>;
}
