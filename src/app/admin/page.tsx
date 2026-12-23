"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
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
  CheckCircle2,
  AlertCircle,
  Activity,
  ShieldAlert,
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

interface BannerState {
  tone: "success" | "error";
  text: string;
}

export default function StandaloneAdminPage() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [statusCode, setStatusCode] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<BannerState | null>(null);

  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLinkingGoogle, setIsLinkingGoogle] = useState(false);
  const isLinkingGoogleRef = useRef(false);

  const nameInputId = useId();
  const emailInputId = useId();

  const fetchOverview = useCallback(async () => {
    const res = await fetch("/api/admin/overview");
    const json = await res.json();
    return { ok: res.ok, status: res.status, json };
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const result = await fetchOverview();
        if (!active) return;
        setStatusCode(result.status);
        if (!result.ok) {
          setError(result.json.error || "Access denied");
          setData(null);
        } else {
          setError(null);
          setData(result.json);
        }
      } catch {
        if (active) setError("Network error loading admin data");
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [fetchOverview]);

  const reloadOverview = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await fetchOverview();
      setStatusCode(result.status);
      if (!result.ok) {
        setError(result.json.error || "Access denied");
        setData(null);
      } else {
        setData(result.json);
      }
    } catch {
      setError("Network error loading admin data");
    } finally {
      setIsLoading(false);
    }
  };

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
        setBanner({ tone: "success", text: json.message });
        setNewName("");
        setNewEmail("");
        await reloadOverview();
      } else {
        setBanner({ tone: "error", text: json.error || "Action failed" });
      }
    } catch {
      setBanner({ tone: "error", text: "Network error performing action" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleKillSwitch = async () => {
    if (!data) return;
    setIsSubmitting(true);
    setBanner(null);
    try {
      const res = await fetch("/api/automation/kill-switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ freeze: !data.isKillSwitchActive }),
      });
      const json = await res.json();
      if (res.ok) {
        setBanner({ tone: "success", text: json.message });
        await reloadOverview();
      } else {
        setBanner({ tone: "error", text: json.error || "Could not update kill switch" });
      }
    } catch {
      setBanner({ tone: "error", text: "Network error updating kill switch" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConnectGoogleMailbox = async () => {
    if (isLinkingGoogleRef.current) return;
    isLinkingGoogleRef.current = true;
    setIsLinkingGoogle(true);
    setBanner(null);
    try {
      const res = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/admin",
        disableRedirect: true,
      });
      if (res && "error" in res && res.error) {
        setBanner({
          tone: "error",
          text: res.error.message || "Google account linking failed.",
        });
        isLinkingGoogleRef.current = false;
        setIsLinkingGoogle(false);
        return;
      }
      const redirectUrl = (res as { data?: { url?: string } })?.data?.url;
      if (redirectUrl) {
        const parsed = new URL(redirectUrl);
        if (!parsed.searchParams.get("response_type")) {
          parsed.searchParams.set("response_type", "code");
        }
        window.location.assign(parsed.toString());
        return;
      }
      setBanner({
        tone: "error",
        text: "Did not receive Google authorization URL.",
      });
      isLinkingGoogleRef.current = false;
      setIsLinkingGoogle(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Google account linking failed";
      setBanner({ tone: "error", text: msg });
      isLinkingGoogleRef.current = false;
      setIsLinkingGoogle(false);
    }
  };

  if (isLoading && !data) {
    return (
      <div className="flex h-80 items-center justify-center">
        <div className="glass-panel rounded-full px-5 py-2.5 flex items-center gap-2.5 text-xs font-medium text-[#0A0B0E] border border-[#0A0B0E]/10">
          <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#1638FF]" />
          <span>Connecting to Neon PostgreSQL...</span>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-md pt-16">
        <div className="glass-card rounded-3xl p-8 md:p-10 text-center space-y-5 border border-[#0A0B0E]/12">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0A0B0E] text-[#FB7185]">
            <Lock className="h-5 w-5" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-semibold tracking-[-0.025em] text-[#0A0B0E]">
              {statusCode === 401 ? "Sign in required" : "Owner access only"}
            </h1>
            <p className="text-xs text-[#515154] leading-relaxed">{error}</p>
          </div>
          <div className="flex justify-center gap-2.5 pt-2">
            {statusCode === 401 ? (
              <Link
                href="/login"
                className="rounded-full bg-[#0A0B0E] hover:bg-[#1638FF] px-6 py-2.5 text-xs font-medium text-[#F1F2F8] transition-colors focus-ring"
              >
                Sign In
              </Link>
            ) : (
              <Link
                href="/dashboard"
                className="rounded-full border border-[#0A0B0E]/15 bg-white/80 hover:bg-white px-6 py-2.5 text-xs font-medium text-[#0A0B0E] transition-colors focus-ring"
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

  const tableStats = [
    { label: "Users", value: data.stats.users },
    { label: "Mailboxes", value: data.stats.gmailAccounts },
    { label: "Threads", value: data.stats.threads },
    { label: "Emails", value: data.stats.emails },
    { label: "Scheduled", value: data.stats.scheduledEmails },
    { label: "Rules", value: data.stats.automationRules },
    { label: "Logs", value: data.stats.automationLogs },
  ];

  return (
    <div className="space-y-7">
      {/* Mission Control Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-4 border-b border-[#0A0B0E]/10">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#0A0B0E] px-3 py-1 text-[11px] font-medium text-[#F1F2F8]">
            <span
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: data.isKillSwitchActive ? "#FB7185" : "#B6F527",
              }}
            />
            <span>
              {data.isKillSwitchActive ? "Automation frozen" : "Systems operational"}
            </span>
          </div>
          <h1 className="text-3xl md:text-4xl font-semibold tracking-[-0.035em] leading-[1.06] text-[#0A0B0E]">
            Mission control
          </h1>
          <p className="text-xs text-[#515154]">
            Restricted to <span className="font-semibold text-[#0A0B0E]">{data.ownerEmail}</span> (
            {data.restrictedBy === "env" ? "ADMIN_EMAIL" : "Primary DB Owner"})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={reloadOverview}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-full glass-panel border border-[#0A0B0E]/12 px-4 py-2.5 text-xs font-medium text-[#0A0B0E] hover:bg-white/80 transition-colors cursor-pointer disabled:opacity-60 focus-ring"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleToggleKillSwitch}
            disabled={isSubmitting}
            className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 focus-ring ${
              data.isKillSwitchActive
                ? "bg-[#B6F527] text-[#0A0B0E] hover:bg-[#a8e51f]"
                : "bg-[#0A0B0E] text-[#F1F2F8] hover:bg-[#FB7185] hover:text-white"
            }`}
          >
            <AlertOctagon className="h-3.5 w-3.5" />
            <span>{data.isKillSwitchActive ? "Resume Automation" : "Kill Switch"}</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {banner && (
        <div
          role={banner.tone === "error" ? "alert" : "status"}
          aria-live={banner.tone === "error" ? "assertive" : "polite"}
          className={`rounded-2xl border px-4 py-3 text-xs flex items-center justify-between gap-4 ${
            banner.tone === "error"
              ? "border-[#FB7185]/45 bg-[#FFF1F3] text-[#9F1239]"
              : "border-[#0A0B0E]/15 bg-[#B6F527]/25 text-[#0A0B0E]"
          }`}
        >
          <span className="flex items-center gap-2 font-medium">
            {banner.tone === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-[#FB7185]" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0A0B0E]" />
            )}
            <span>{banner.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-[11px] font-medium underline cursor-pointer shrink-0 focus-ring rounded"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Neon PostgreSQL Live Monitor */}
      <section className="glass-card rounded-3xl p-6 md:p-7 border border-[#0A0B0E]/10 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#0A0B0E] text-[#B6F527]">
              <Database className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-[#0A0B0E]">
                Neon PostgreSQL live monitor
              </h2>
              <p className="text-xs text-[#515154] flex items-center gap-2 mt-0.5">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: data.systemHealth.dbConnected ? "#B6F527" : "#FB7185",
                  }}
                />
                <span>
                  {data.systemHealth.dbConnected ? "Connected" : "Disconnected"} &middot;{" "}
                  {data.systemHealth.provider}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="inline-flex items-baseline gap-1.5 rounded-2xl border border-[#0A0B0E]/10 bg-white/75 px-4 py-2">
              <span className="text-2xl font-semibold tracking-[-0.04em] tabular-nums text-[#0A0B0E]">
                {data.systemHealth.dbLatencyMs}
              </span>
              <span className="text-[11px] font-medium text-[#515154]">ms latency</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {envItems.map((item) => (
                <span
                  key={item.label}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                    item.ok
                      ? "border-[#0A0B0E]/12 bg-white/80 text-[#0A0B0E]"
                      : "border-[#FB7185]/45 bg-[#FFF1F3] text-[#9F1239]"
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: item.ok ? "#1638FF" : "#FB7185" }}
                  />
                  <span>{item.label}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* 7-Table Row Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 rounded-2xl border border-[#0A0B0E]/12 bg-white/65 overflow-hidden divide-x divide-y lg:divide-y-0 divide-[#0A0B0E]/10">
          {tableStats.map((t) => (
            <div key={t.label} className="p-4 flex flex-col justify-between gap-2">
              <span className="text-[11px] font-medium text-[#515154]">{t.label}</span>
              <span className="text-2xl font-semibold tracking-[-0.03em] tabular-nums text-[#0A0B0E]">
                {t.value.toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Accounts & Mailboxes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Accounts Manager */}
        <section className="lg:col-span-6 glass-card rounded-3xl p-6 border border-[#0A0B0E]/10 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Users className="h-4 w-4 text-[#1638FF]" />
              <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-[#0A0B0E]">
                Accounts manager
              </h2>
            </div>

            <button
              type="button"
              onClick={() => void handleConnectGoogleMailbox()}
              disabled={isLinkingGoogle}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#1638FF]/30 bg-[#1638FF]/8 hover:bg-[#1638FF] text-[#1638FF] hover:text-white px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-60 focus-ring"
            >
              <span>{isLinkingGoogle ? "Redirecting..." : "Link Google Account"}</span>
              <ExternalLink className="h-3 w-3" />
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runAction({ action: "add-account", name: newName, email: newEmail });
            }}
            className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
          >
            <div className="sm:col-span-4 space-y-1">
              <label htmlFor={nameInputId} className="sr-only">
                Full name
              </label>
              <input
                id={nameInputId}
                type="text"
                autoComplete="name"
                placeholder="Name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full rounded-xl border border-[#0A0B0E]/12 bg-white/80 px-3.5 py-2.5 text-xs text-[#0A0B0E] placeholder:text-[#86868B] focus-ring"
              />
            </div>

            <div className="sm:col-span-5 space-y-1">
              <label htmlFor={emailInputId} className="sr-only">
                Email address
              </label>
              <input
                id={emailInputId}
                type="email"
                required
                autoComplete="email"
                placeholder="Email address"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full rounded-xl border border-[#0A0B0E]/12 bg-white/80 px-3.5 py-2.5 text-xs text-[#0A0B0E] placeholder:text-[#86868B] focus-ring"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="sm:col-span-3 inline-flex items-center justify-center gap-1 rounded-full bg-[#0A0B0E] hover:bg-[#1638FF] px-4 py-2.5 text-xs font-medium text-[#F1F2F8] transition-colors cursor-pointer disabled:opacity-60 focus-ring"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </form>

          <ul className="divide-y divide-[#0A0B0E]/8 rounded-2xl border border-[#0A0B0E]/10 bg-white/60 overflow-hidden">
            {data.users.map((u) => (
              <li
                key={u.id}
                className="flex items-center justify-between px-4 py-3.5 gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-semibold text-[#0A0B0E] truncate">{u.name}</p>
                    {u.isOwner && (
                      <span className="rounded-full bg-[#0A0B0E] px-2 py-0.5 text-[10px] font-medium text-[#B6F527]">
                        Owner
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#515154] truncate tabular-nums">
                    {u.email} &middot; {u.gmailCount} mailbox{u.gmailCount === 1 ? "" : "es"} &middot;{" "}
                    {u.ruleCount} rule{u.ruleCount === 1 ? "" : "s"}
                  </p>
                </div>

                {!u.isOwner && u.id !== data.currentUserId && (
                  <button
                    type="button"
                    onClick={() => void runAction({ action: "remove-user", userId: u.id })}
                    disabled={isSubmitting}
                    aria-label={`Remove ${u.email}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#515154] hover:bg-[#FFF1F3] hover:text-[#9F1239] transition-colors cursor-pointer disabled:opacity-50 focus-ring"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>

        {/* Connected Gmail Mailboxes */}
        <section className="lg:col-span-6 glass-card rounded-3xl p-6 border border-[#0A0B0E]/10 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-[#0A0B0E]" />
              <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-[#0A0B0E]">
                Connected Gmail mailboxes
              </h2>
            </div>

            <button
              type="button"
              onClick={() => void runAction({ action: "heal-syncs" })}
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#0A0B0E]/15 bg-white/75 hover:bg-[#0A0B0E] hover:text-[#F1F2F8] px-3.5 py-1.5 text-xs font-medium text-[#0A0B0E] transition-colors cursor-pointer disabled:opacity-60 focus-ring"
            >
              <Wrench className="h-3 w-3" />
              <span>Heal Syncs</span>
            </button>
          </div>

          {data.accounts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#0A0B0E]/15 bg-white/45 p-8 text-center">
              <p className="text-xs font-medium text-[#0A0B0E]">No Gmail mailboxes linked yet</p>
              <p className="text-[11px] text-[#515154] mt-1">
                Use Link Google Account in Accounts manager to connect a mailbox.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#0A0B0E]/8 rounded-2xl border border-[#0A0B0E]/10 bg-white/60 overflow-hidden">
              {data.accounts.map((acc) => {
                const isSyncing = acc.syncStatus === "syncing";
                return (
                  <li
                    key={acc.id}
                    className="flex items-center justify-between px-4 py-3.5 gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <p className="text-xs font-semibold text-[#0A0B0E] truncate">{acc.email}</p>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium border ${
                            isSyncing
                              ? "border-[#1638FF]/30 bg-[#1638FF]/10 text-[#1638FF]"
                              : "border-[#0A0B0E]/12 bg-[#B6F527]/40 text-[#0A0B0E]"
                          }`}
                        >
                          {acc.syncStatus}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#515154] tabular-nums">
                        {acc.threadCount} threads &middot; {acc.emailCount} emails &middot;{" "}
                        {acc.hasWatch ? "Watch active" : "Polling"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        void runAction({ action: "remove-gmail", gmailAccountId: acc.id })
                      }
                      disabled={isSubmitting}
                      aria-label={`Disconnect ${acc.email}`}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#515154] hover:bg-[#FFF1F3] hover:text-[#9F1239] transition-colors cursor-pointer disabled:opacity-50 focus-ring"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Recent Automation Activity Preview */}
      <section className="glass-card rounded-3xl p-6 border border-[#0A0B0E]/10 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Activity className="h-4 w-4 text-[#1638FF]" />
            <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-[#0A0B0E]">
              Recent automation activity
            </h2>
          </div>
          <span className="rounded-full border border-[#0A0B0E]/10 bg-white/70 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-[#515154]">
            {data.recentLogs.length} recent
          </span>
        </div>

        {data.recentLogs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#0A0B0E]/15 bg-white/45 p-7 text-center">
            <p className="text-xs text-[#515154]">No automation logs recorded yet.</p>
          </div>
        ) : (
          <ul className="divide-y divide-[#0A0B0E]/8 rounded-2xl border border-[#0A0B0E]/10 bg-white/60 overflow-hidden">
            {data.recentLogs.map((log) => {
              const isOk = log.status === "SUCCESS";
              return (
                <li
                  key={log.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3 gap-2"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    {isOk ? (
                      <CheckCircle2 className="h-4 w-4 text-[#0A0B0E] mt-0.5 shrink-0" />
                    ) : (
                      <ShieldAlert className="h-4 w-4 text-[#FB7185] mt-0.5 shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#0A0B0E] truncate">
                        {log.subject}
                      </p>
                      <p className="text-[11px] text-[#515154] truncate">
                        {log.ruleName} &middot; {log.actionTaken} &middot; {log.senderEmail}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0 pl-6 sm:pl-0">
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                        isOk
                          ? "border-[#0A0B0E]/12 bg-[#B6F527]/70 text-[#0A0B0E]"
                          : "border-[#FB7185]/45 bg-[#FFF1F3] text-[#9F1239]"
                      }`}
                    >
                      {log.status}
                    </span>
                    <span className="text-[11px] tabular-nums text-[#515154]">
                      {new Date(log.createdAt).toLocaleString([], {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
