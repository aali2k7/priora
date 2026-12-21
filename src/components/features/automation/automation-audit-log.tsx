"use client";

import React, { useState, useEffect } from "react";
import {
  Zap,
  Sparkles,
  Power,
  Plus,
  Trash2,
  RefreshCw,
  CheckCircle2,
  ShieldAlert,
  Mail,
} from "lucide-react";

export interface AutomationRuleItem {
  id: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  totalTriggered: number;
  lastTriggeredAt?: string | null;
}

export interface AutomationLogEntry {
  id: string;
  rule?: { id: string; name: string } | null;
  emailSubject?: string | null;
  senderEmail?: string | null;
  actionExecuted: string;
  status: "SUCCESS" | "BLOCKED_GUARDRAIL" | "ERROR";
  createdAt: string;
}

export function AutomationAuditLogView() {
  const [rules, setRules] = useState<AutomationRuleItem[]>([]);
  const [logs, setLogs] = useState<AutomationLogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isKillSwitchActive, setIsKillSwitchActive] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);

  const [ruleName, setRuleName] = useState("");
  const [matchField, setMatchField] = useState<"subject" | "senderEmail">("subject");
  const [matchText, setMatchText] = useState("");
  const [actionType, setActionType] = useState<"SAFE_AUTO_SEND" | "GENERATE_AI_DRAFT" | "AUTO_ARCHIVE">("SAFE_AUTO_SEND");
  const [isSaving, setIsSaving] = useState(false);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [rulesRes, logsRes, killRes] = await Promise.all([
        fetch("/api/automation/rules"),
        fetch("/api/automation/logs"),
        fetch("/api/automation/kill-switch"),
      ]);
      if (rulesRes.ok) {
        const r = await rulesRes.json();
        setRules(r.data || []);
      }
      if (logsRes.ok) {
        const l = await logsRes.json();
        setLogs(l.data || []);
      }
      if (killRes.ok) {
        const k = await killRes.json();
        setIsKillSwitchActive(!!k.isKillSwitchActive);
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const createPresetOrRule = async (payload: {
    name: string;
    description: string;
    conditions: Array<{ field: string; operator: string; value: string }>;
    actions: Array<{ type: string; parameters?: Record<string, unknown> }>;
  }) => {
    setIsSaving(true);
    setBanner(null);
    try {
      const res = await fetch("/api/automation/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setBanner(`Activated rule: ${payload.name}`);
        setRuleName("");
        setMatchText("");
        await loadData();
      }
    } finally {
      setIsSaving(false);
    }
  };

  const toggleRule = async (id: string, isActive: boolean) => {
    await fetch("/api/automation/rules", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isActive: !isActive }),
    });
    await loadData();
  };

  const deleteRule = async (id: string) => {
    await fetch(`/api/automation/rules?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    await loadData();
  };

  const toggleKillSwitch = async () => {
    const res = await fetch("/api/automation/kill-switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ freeze: !isKillSwitchActive }),
    });
    const json = await res.json();
    if (res.ok) {
      setIsKillSwitchActive(!!json.isKillSwitchActive);
      setBanner(json.message);
    }
  };

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-8 animate-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Auto-Reply & Smart Rules</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-xl">
            Tell Priora how to handle incoming mail automatically — draft replies, send safe auto-replies with a 60s grace window, or archive newsletters.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={loadData}
            disabled={isLoading}
            className="inline-flex items-center space-x-1.5 rounded-full glass-panel px-4 py-2 text-xs font-medium cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>

          <button
            onClick={toggleKillSwitch}
            className={`inline-flex items-center space-x-1.5 rounded-full px-4 py-2 text-xs font-medium cursor-pointer transition-colors ${
              isKillSwitchActive
                ? "bg-[var(--status-urgent)] text-white"
                : "glass-panel text-[var(--status-urgent)] hover:bg-[var(--status-urgent-subtle)]"
            }`}
          >
            <Power className="h-3.5 w-3.5" />
            <span>{isKillSwitchActive ? "Resume Rules" : "Pause All"}</span>
          </button>
        </div>
      </div>

      {banner && (
        <div className="glass-card rounded-2xl px-4 py-3 text-xs text-[var(--accent-primary)] flex items-center justify-between">
          <span>{banner}</span>
          <button onClick={() => setBanner(null)} className="underline text-[11px] cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* 1. One-Click Auto-Reply Presets */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          onClick={() =>
            createPresetOrRule({
              name: "Auto-Draft Action Replies",
              description: "Prepares an AI reply draft when an email requires action.",
              conditions: [{ field: "category", operator: "EQUALS", value: "action_required" }],
              actions: [{ type: "GENERATE_AI_DRAFT", parameters: { tone: "concise" } }],
            })
          }
          disabled={isSaving}
          className="glass-card rounded-3xl p-5 text-left space-y-2 hover:border-[var(--accent-primary-border)] transition-all cursor-pointer"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]">
            <Sparkles className="h-4 w-4" />
          </div>
          <p className="text-xs font-semibold">Auto-Draft Action Replies</p>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Instantly pre-writes a concise reply whenever a thread needs your response.
          </p>
        </button>

        <button
          onClick={() =>
            createPresetOrRule({
              name: "Safe Auto-Reply (Meeting / Intro)",
              description: "Queues an AI reply with a 60s cancel window for scheduling emails.",
              conditions: [{ field: "subject", operator: "CONTAINS", value: "meeting" }],
              actions: [{ type: "SAFE_AUTO_SEND", parameters: { tone: "friendly" } }],
            })
          }
          disabled={isSaving}
          className="glass-card rounded-3xl p-5 text-left space-y-2 hover:border-[var(--accent-primary-border)] transition-all cursor-pointer"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--status-success-subtle)] text-[var(--status-success)]">
            <Mail className="h-4 w-4" />
          </div>
          <p className="text-xs font-semibold">Safe Auto-Reply (60s Grace)</p>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Automatically replies to matching requests while blocking bots & urgent complaints.
          </p>
        </button>

        <button
          onClick={() =>
            createPresetOrRule({
              name: "Auto-Archive Newsletters",
              description: "Archives promotional or newsletter emails automatically.",
              conditions: [{ field: "category", operator: "EQUALS", value: "newsletter" }],
              actions: [{ type: "AUTO_ARCHIVE" }],
            })
          }
          disabled={isSaving}
          className="glass-card rounded-3xl p-5 text-left space-y-2 hover:border-[var(--accent-primary-border)] transition-all cursor-pointer"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--status-ai-subtle)] text-[var(--status-ai)]">
            <Zap className="h-4 w-4" />
          </div>
          <p className="text-xs font-semibold">Auto-Archive Newsletters</p>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Keeps low-priority updates out of your main inbox automatically.
          </p>
        </button>
      </section>

      {/* 2. Create Custom Auto-Reply Rule */}
      <section className="glass-card rounded-3xl p-6 space-y-4">
        <h3 className="text-sm font-semibold">Create Custom Rule</h3>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!matchText.trim()) return;
            createPresetOrRule({
              name: ruleName.trim() || `Auto-handle "${matchText.trim()}"`,
              description: `When ${matchField} contains "${matchText.trim()}"`,
              conditions: [{ field: matchField, operator: "CONTAINS", value: matchText.trim() }],
              actions: [{ type: actionType, parameters: { tone: "concise" } }],
            });
          }}
          className="grid grid-cols-1 sm:grid-cols-12 gap-2.5"
        >
          <input
            type="text"
            placeholder="Rule name (e.g. Client Auto-Reply)"
            value={ruleName}
            onChange={(e) => setRuleName(e.target.value)}
            className="sm:col-span-3 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-3.5 py-2 text-xs focus-ring"
          />
          <select
            value={matchField}
            onChange={(e) => setMatchField(e.target.value as "subject" | "senderEmail")}
            className="sm:col-span-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-3 py-2 text-xs focus-ring"
          >
            <option value="subject">Subject has</option>
            <option value="senderEmail">Sender has</option>
          </select>
          <input
            type="text"
            required
            placeholder="Keyword or domain..."
            value={matchText}
            onChange={(e) => setMatchText(e.target.value)}
            className="sm:col-span-3 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-3.5 py-2 text-xs focus-ring"
          />
          <select
            value={actionType}
            onChange={(e) =>
              setActionType(e.target.value as "SAFE_AUTO_SEND" | "GENERATE_AI_DRAFT" | "AUTO_ARCHIVE")
            }
            className="sm:col-span-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80 px-3 py-2 text-xs focus-ring"
          >
            <option value="SAFE_AUTO_SEND">Auto-Reply</option>
            <option value="GENERATE_AI_DRAFT">AI Draft</option>
            <option value="AUTO_ARCHIVE">Archive</option>
          </select>
          <button
            type="submit"
            disabled={isSaving}
            className="sm:col-span-2 inline-flex items-center justify-center space-x-1 rounded-full bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] px-4 py-2 text-xs font-medium text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </form>
      </section>

      {/* 3. Active Rules & Execution Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 glass-card rounded-3xl p-6 space-y-4">
          <h3 className="text-sm font-semibold">Your Rules ({rules.length})</h3>
          {rules.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-4">
              Click any preset above to turn on automatic replies or triage.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 overflow-hidden">
              {rules.map((r) => (
                <div key={r.id} className="flex items-center justify-between px-4 py-3 gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{r.name}</p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      {r.description || "Active rule"} • {r.totalTriggered} runs
                    </p>
                  </div>
                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      onClick={() => toggleRule(r.id, r.isActive)}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-medium cursor-pointer ${
                        r.isActive
                          ? "bg-[var(--status-success-subtle)] text-[var(--status-success)]"
                          : "bg-[var(--bg-surface-hover)] text-[var(--text-muted)]"
                      }`}
                    >
                      {r.isActive ? "Active" : "Paused"}
                    </button>
                    <button
                      onClick={() => deleteRule(r.id)}
                      className="rounded-full p-1 text-[var(--text-muted)] hover:text-[var(--status-urgent)] cursor-pointer"
                      title="Delete rule"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-6 glass-card rounded-3xl p-6 space-y-4">
          <h3 className="text-sm font-semibold">Recent Activity ({logs.length})</h3>
          {logs.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-4">
              No automated actions triggered yet.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 overflow-hidden">
              {logs.slice(0, 8).map((log) => (
                <div key={log.id} className="flex items-center justify-between px-4 py-3 gap-3">
                  <div className="flex items-center space-x-2.5 min-w-0">
                    {log.status === "SUCCESS" ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--status-success)] shrink-0" />
                    ) : (
                      <ShieldAlert className="h-3.5 w-3.5 text-[var(--status-action)] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate">
                        {log.emailSubject || log.rule?.name || "Automated Rule"}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] truncate">
                        {log.actionExecuted} • {log.senderEmail || "System"}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] text-[var(--text-muted)] shrink-0">
                    {new Date(log.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
