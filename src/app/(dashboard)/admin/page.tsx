"use client";

import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ShieldCheck,
  Database,
  RefreshCw,
  AlertOctagon,
  CheckCircle2,
  XCircle,
  Users,
  Mail,
  Zap,
  Clock,
  Wrench,
} from "lucide-react";

interface AdminOverviewData {
  adminRestricted: boolean;
  currentUserEmail: string;
  isKillSwitchActive: boolean;
  systemHealth: {
    dbConnected: boolean;
    dbLatencyMs: number;
    env: {
      database: boolean;
      googleOAuth: boolean;
      betterAuthSecret: boolean;
      groqAi: boolean;
      geminiAi: boolean;
      gmailPubSub: boolean;
      adminLock: boolean;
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
  accounts: Array<{
    id: string;
    email: string;
    lastSyncedAt: string | null;
    hasWatch: boolean;
    syncStatus: string;
    syncUpdatedAt: string | null;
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

export default function AdminConsolePage() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<string | null>(null);
  const [isTogglingKillSwitch, setIsTogglingKillSwitch] = useState(false);
  const [isHealing, setIsHealing] = useState(false);

  const loadOverview = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/overview");
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Failed to load admin console");
        setData(null);
      } else {
        setData(json);
      }
    } catch {
      setError("Network error while loading admin overview");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handleToggleKillSwitch = async () => {
    if (!data) return;
    setIsTogglingKillSwitch(true);
    try {
      const res = await fetch("/api/automation/kill-switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ freeze: !data.isKillSwitchActive }),
      });
      const json = await res.json();
      if (res.ok) {
        setActionBanner(json.message);
        await loadOverview();
      }
    } finally {
      setIsTogglingKillSwitch(false);
    }
  };

  const handleHealSyncs = async () => {
    setIsHealing(true);
    try {
      const res = await fetch("/api/admin/overview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "heal-syncs" }),
      });
      const json = await res.json();
      if (res.ok) {
        setActionBanner(json.message);
        await loadOverview();
      }
    } finally {
      setIsHealing(false);
    }
  };

  if (isLoading && !data) {
    return (
      <div className="flex h-72 items-center justify-center p-8">
        <div className="flex items-center space-x-2 text-xs text-[var(--text-secondary)]">
          <RefreshCw className="h-4 w-4 animate-spin text-[var(--accent-primary)]" />
          <span>Loading Admin Control Center...</span>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 md:p-8 max-w-4xl mx-auto">
        <Card className="p-6 text-center space-y-3">
          <XCircle className="h-8 w-8 text-[var(--status-urgent)] mx-auto" />
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">Admin Access Unavailable</h2>
          <p className="text-xs text-[var(--text-secondary)]">{error || "Unable to load console."}</p>
          <Button size="sm" variant="outline" onClick={loadOverview}>
            Retry
          </Button>
        </Card>
      </div>
    );
  }

  const envChecks = [
    { label: "Neon PostgreSQL", ok: data.systemHealth.env.database, note: `${data.systemHealth.dbLatencyMs}ms` },
    { label: "Google OAuth", ok: data.systemHealth.env.googleOAuth, note: "Gmail scopes" },
    { label: "Better Auth Secret", ok: data.systemHealth.env.betterAuthSecret, note: "Session signing" },
    { label: "Groq AI", ok: data.systemHealth.env.groqAi, note: "Fast triage" },
    { label: "Gemini AI", ok: data.systemHealth.env.geminiAi, note: "Briefing & drafts" },
    { label: "Gmail Pub/Sub", ok: data.systemHealth.env.gmailPubSub, note: "Real-time push" },
  ];

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center space-x-2">
            <ShieldCheck className="h-5 w-5 text-[var(--accent-primary)]" />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Admin & AI Agent Control Center
            </h2>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Production health, connected Gmail accounts, and autonomous agent governance.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm" onClick={loadOverview} disabled={isLoading} className="text-xs">
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            size="sm"
            variant={data.isKillSwitchActive ? "danger" : "outline"}
            onClick={handleToggleKillSwitch}
            disabled={isTogglingKillSwitch}
            className={`text-xs ${
              data.isKillSwitchActive
                ? "bg-[var(--status-urgent)] text-white hover:opacity-90"
                : "border-[var(--status-urgent-border)] text-[var(--status-urgent)]"
            }`}
          >
            <AlertOctagon className="h-3.5 w-3.5 mr-1.5" />
            {data.isKillSwitchActive ? "Kill Switch ACTIVE (Resume)" : "Activate Kill Switch"}
          </Button>
        </div>
      </div>

      {!data.adminRestricted && (
        <div className="rounded-lg border border-[var(--status-action-border)] bg-[var(--status-action-subtle)] px-4 py-2.5 text-xs text-[var(--status-action)]">
          <strong>Deploy Tip:</strong> Set <code>ADMIN_EMAIL={data.currentUserEmail}</code> in your production
          environment variables to restrict this console to authorized administrators only.
        </div>
      )}

      {actionBanner && (
        <div className="rounded-lg border border-[var(--status-success-border)] bg-[var(--status-success-subtle)] px-4 py-2.5 text-xs text-[var(--status-success)] flex items-center justify-between">
          <span>{actionBanner}</span>
          <button onClick={() => setActionBanner(null)} className="underline text-[11px] cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Telemetry Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Users", value: data.stats.users, icon: Users },
          { label: "Gmail Accounts", value: data.stats.gmailAccounts, icon: Mail },
          { label: "Cached Threads", value: data.stats.threads, icon: Database },
          { label: "Automation Rules", value: data.stats.automationRules, icon: Zap },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="p-4">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span>{stat.label}</span>
                <Icon className="h-3.5 w-3.5" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[var(--text-primary)]">{stat.value}</p>
            </Card>
          );
        })}
      </div>

      {/* Environment & Service Readiness */}
      <Card className="p-5 space-y-4">
        <CardHeader className="p-0">
          <CardTitle className="text-sm font-semibold">Deploy & Service Readiness</CardTitle>
          <CardDescription className="text-xs">
            Live verification of database connectivity and required production environment keys.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {envChecks.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5"
            >
              <div>
                <p className="text-xs font-semibold text-[var(--text-primary)]">{item.label}</p>
                <p className="text-[11px] text-[var(--text-muted)]">{item.note}</p>
              </div>
              {item.ok ? (
                <Badge variant="success" dot>
                  Ready
                </Badge>
              ) : (
                <Badge variant="warning" dot>
                  Missing
                </Badge>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Connected Gmail Accounts */}
      <Card className="p-5 space-y-4">
        <CardHeader className="p-0 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold">Connected Gmail Accounts</CardTitle>
            <CardDescription className="text-xs">
              Sync health, thread counts, and push watch status across accounts.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={handleHealSyncs} disabled={isHealing} className="text-xs">
            <Wrench className="h-3.5 w-3.5 mr-1.5" />
            {isHealing ? "Healing..." : "Heal Stuck Syncs"}
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {data.accounts.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-4 text-center">
              No Gmail accounts connected yet.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)] overflow-hidden">
              {data.accounts.map((acc) => (
                <div
                  key={acc.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-[var(--bg-canvas)] gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[var(--text-primary)] truncate">{acc.email}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {acc.threadCount} threads • {acc.emailCount} messages • Watch:{" "}
                      {acc.hasWatch ? "Active" : "Polling"}
                    </p>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0">
                    <Badge variant={acc.syncStatus === "syncing" ? "warning" : "success"} dot>
                      {acc.syncStatus}
                    </Badge>
                    <span className="text-[11px] text-[var(--text-muted)] flex items-center">
                      <Clock className="h-3 w-3 mr-1" />
                      {acc.lastSyncedAt ? new Date(acc.lastSyncedAt).toLocaleString() : "Never"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Automation Logs */}
      <Card className="p-5 space-y-4">
        <CardHeader className="p-0">
          <CardTitle className="text-sm font-semibold">Recent Autonomous Actions</CardTitle>
          <CardDescription className="text-xs">
            Latest {data.recentLogs.length} executions across {data.stats.automationLogs} total logged events.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {data.recentLogs.length === 0 ? (
            <div className="flex items-center justify-center space-x-2 py-6 text-xs text-[var(--text-muted)]">
              <CheckCircle2 className="h-4 w-4 text-[var(--status-success)]" />
              <span>No autonomous actions executed yet.</span>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)] overflow-hidden">
              {data.recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between p-3 bg-[var(--bg-canvas)] text-xs gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--text-primary)] truncate">{log.subject}</p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      {log.ruleName} • {log.senderEmail}
                    </p>
                  </div>
                  <Badge variant={log.status === "SUCCESS" ? "success" : "warning"}>
                    {log.actionTaken}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
