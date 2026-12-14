"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import {
  Database,
  RefreshCw,
  AlertOctagon,
  Users,
  Mail,
  Wrench,
  Plus,
  Trash2,
  Lock,
  ExternalLink,
} from "lucide-react";

interface AdminOverviewData {
  restrictedBy: "env" | "owner";
  ownerEmail: string;
  currentUserEmail: string;
  currentUserId: string;
  isKillSwitchActive: boolean;
  systemHealth: {
    provider: string;
    dbConnected: boolean;
    dbLatencyMs: number;
    env: {
      database: boolean;
      googleOAuth: boolean;
      betterAuthSecret: boolean;
      groqAi: boolean;
      geminiAi: boolean;
      gmailPubSub: boolean;
    };
  };
  stats: {
    users: number;
    gmailAccounts: number;
    threads: number;
    emails: number;
    scheduledEmails: number;
    automationRules: number;
    automationLogs: number;
  };
  users: Array<{
    id: string;
    name: string;
    email: string;
    createdAt: string;
    gmailCount: number;
    ruleCount: number;
    isOwner: boolean;
  }>;
  accounts: Array<{
    id: string;
    email: string;
    lastSyncedAt: string | null;
    hasWatch: boolean;
    syncStatus: string;
    threadCount: number;
    emailCount: number;
  }>;
  recentLogs: Array<{
    id: string;
    ruleName: string;
    actionTaken: string;
    status: string;
    senderEmail: string;
    subject: string;
    createdAt: string;
  }>;
}

export default function StandaloneAdminPage() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [statusCode, setStatusCode] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadOverview = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/overview");
      setStatusCode(res.status);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Access denied");
        setData(null);
      } else {
        setData(json);
      }
    } catch {
      setError("Network error loading admin data");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const runAction = async (payload: Record<string, unknown>) => {
    setIsSubmitting(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/overview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (res.ok) {
        setBanner(json.message);
        setNewName("");
        setNewEmail("");
        await loadOverview();
      } else {
        setBanner(json.error || "Action failed");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleKillSwitch = async () => {
    if (!data) return;
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/automation/kill-switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ freeze: !data.isKillSwitchActive }),
      });
      const json = await res.json();
      if (res.ok) {
        setBanner(json.message);
        await loadOverview();
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConnectGoogleMailbox = async () => {
    await authClient.signIn.social({
      provider: "google",
      callbackURL: "/admin",
    });
  };

  if (isLoading && !data) {
    return (
      <div className="flex h-72 items-center justify-center">
        <div className="flex items-center space-x-2.5 text-xs text-[var(--text-secondary)]">
          <RefreshCw className="h-4 w-4 animate-spin text-[var(--accent-primary)]" />
          <span>Connecting to Neon PostgreSQL...</span>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-md pt-16">
        <div className="glass-card rounded-3xl p-8 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--status-urgent-subtle)] text-[var(--status-urgent)]">
            <Lock className="h-5 w-5" />
          </div>
          <h2 className="text-base font-semibold">
            {statusCode === 401 ? "Sign In Required" : "Owner Access Only"}
          </h2>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{error}</p>
          <div className="flex justify-center space-x-2.5 pt-2">
            {statusCode === 401 ? (
              <Link
                href="/login"
                className="rounded-full bg-[var(--accent-primary)] px-5 py-2 text-xs font-medium text-white"
              >
                Sign In
              </Link>
            ) : (
              <Link
                href="/dashboard"
                className="rounded-full glass-panel px-5 py-2 text-xs font-medium text-[var(--text-primary)]"
              >
                Return to App
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  const envItems = [
    { label: "Neon PostgreSQL", ok: data.systemHealth.env.database },
    { label: "Google OAuth", ok: data.systemHealth.env.googleOAuth },
    { label: "Better Auth", ok: data.systemHealth.env.betterAuthSecret },
    { label: "Groq AI", ok: data.systemHealth.env.groqAi },
    { label: "Gemini AI", ok: data.systemHealth.env.geminiAi },
    { label: "Gmail Pub/Sub", ok: data.systemHealth.env.gmailPubSub },
  ];

  return (
    <div className="space-y-8">
      {/* Top Status & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Database & Accounts</h1>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Locked to owner <span className="font-medium text-[var(--text-primary)]">{data.ownerEmail}</span>{" "}
            ({data.restrictedBy === "env" ? "ADMIN_EMAIL" : "Primary DB Owner"})
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={loadOverview}
            disabled={isLoading}
            className="inline-flex items-center space-x-1.5 rounded-full glass-panel px-4 py-2 text-xs font-medium hover:bg-[var(--bg-surface-hover)] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={handleToggleKillSwitch}
            disabled={isSubmitting}
            className={`inline-flex items-center space-x-1.5 rounded-full px-4 py-2 text-xs font-medium transition-all cursor-pointer ${
              data.isKillSwitchActive
                ? "bg-[var(--status-urgent)] text-white"
                : "glass-panel text-[var(--status-urgent)] hover:bg-[var(--status-urgent-subtle)]"
            }`}
          >
            <AlertOctagon className="h-3.5 w-3.5" />
            <span>{data.isKillSwitchActive ? "Resume Automation" : "Kill Switch"}</span>
          </button>
        </div>
      </div>

      {banner && (
        <div className="glass-card rounded-2xl px-4 py-3 text-xs text-[var(--accent-primary)] flex items-center justify-between">
          <span>{banner}</span>
          <button onClick={() => setBanner(null)} className="text-[11px] underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Neon PostgreSQL Monitor */}
      <section className="glass-card rounded-3xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[var(--status-success-subtle)] text-[var(--status-success)]">
              <Database className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold">Neon PostgreSQL Monitor</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Connected • {data.systemHealth.dbLatencyMs}ms query latency
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {envItems.map((item) => (
              <span
                key={item.label}
                className={`rounded-full px-2.5 py-1 text-[10px] font-medium border ${
                  item.ok
                    ? "bg-[var(--status-success-subtle)] text-[var(--status-success)] border-[var(--status-success-border)]"
                    : "bg-[var(--status-action-subtle)] text-[var(--status-action)] border-[var(--status-action-border)]"
                }`}
              >
                {item.label}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            { label: "Users", value: data.stats.users },
            { label: "Mailboxes", value: data.stats.gmailAccounts },
            { label: "Threads", value: data.stats.threads },
            { label: "Emails", value: data.stats.emails },
            { label: "Scheduled", value: data.stats.scheduledEmails },
            { label: "Rules", value: data.stats.automationRules },
            { label: "Logs", value: data.stats.automationLogs },
          ].map((t) => (
            <div
              key={t.label}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-3.5"
            >
              <p className="text-[11px] text-[var(--text-muted)]">{t.label}</p>
              <p className="mt-1 text-xl font-semibold tracking-tight">{t.value}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Add & Manage Accounts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: User Accounts + Add Account */}
        <section className="lg:col-span-6 glass-card rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <Users className="h-4 w-4 text-[var(--accent-primary)]" />
              <h2 className="text-sm font-semibold">Accounts in Neon</h2>
            </div>
            <button
              onClick={handleConnectGoogleMailbox}
              className="inline-flex items-center space-x-1 text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
            >
              <span>Link Google Account</span>
              <ExternalLink className="h-3 w-3" />
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runAction({ action: "add-account", name: newName, email: newEmail });
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              placeholder="Name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="flex-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-3.5 py-2 text-xs focus-ring"
            />
            <input
              type="email"
              required
              placeholder="Email address"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="flex-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-3.5 py-2 text-xs focus-ring"
            />
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center space-x-1 rounded-full bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] px-4 py-2 text-xs font-medium text-white cursor-pointer shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </form>

          <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 overflow-hidden">
            {data.users.map((u) => (
              <div key={u.id} className="flex items-center justify-between px-4 py-3 gap-3">
                <div className="min-w-0">
                  <div className="flex items-center space-x-2">
                    <p className="text-xs font-semibold truncate">{u.name}</p>
                    {u.isOwner && (
                      <span className="rounded-full bg-[var(--accent-primary-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent-primary)]">
                        Owner
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] truncate">
                    {u.email} • {u.gmailCount} mailbox(es)
                  </p>
                </div>

                {!u.isOwner && u.id !== data.currentUserId && (
                  <button
                    onClick={() => runAction({ action: "remove-user", userId: u.id })}
                    disabled={isSubmitting}
                    className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--status-urgent-subtle)] hover:text-[var(--status-urgent)] transition-colors cursor-pointer"
                    title="Remove account"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Right: Connected Gmail Mailboxes */}
        <section className="lg:col-span-6 glass-card rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <Mail className="h-4 w-4 text-[var(--status-ai)]" />
              <h2 className="text-sm font-semibold">Connected Gmail Mailboxes</h2>
            </div>
            <button
              onClick={() => runAction({ action: "heal-syncs" })}
              disabled={isSubmitting}
              className="inline-flex items-center space-x-1 rounded-full border border-[var(--border-subtle)] px-3 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
            >
              <Wrench className="h-3 w-3" />
              <span>Heal Syncs</span>
            </button>
          </div>

          <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 overflow-hidden">
            {data.accounts.length === 0 ? (
              <p className="p-6 text-center text-xs text-[var(--text-muted)]">
                No Gmail mailboxes linked yet.
              </p>
            ) : (
              data.accounts.map((acc) => (
                <div key={acc.id} className="flex items-center justify-between px-4 py-3 gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{acc.email}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {acc.threadCount} threads • {acc.emailCount} emails • {acc.syncStatus}
                    </p>
                  </div>
                  <button
                    onClick={() => runAction({ action: "remove-gmail", gmailAccountId: acc.id })}
                    disabled={isSubmitting}
                    className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--status-urgent-subtle)] hover:text-[var(--status-urgent)] transition-colors cursor-pointer shrink-0"
                    title="Disconnect mailbox"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
