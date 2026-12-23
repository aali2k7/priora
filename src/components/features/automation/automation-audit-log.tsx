"use client";

import React, { useState, useEffect, useCallback, useId } from "react";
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
  AlertCircle,
  ArrowUpRight,
} from "lucide-react";
import {
  getAutomationStateAction,
  createAutomationRuleAction,
  toggleAutomationRuleAction,
  deleteAutomationRuleAction,
  toggleKillSwitchAction,
} from "@/server/actions/automation";
import type { RuleCondition, RuleAction } from "@/server/services/automation-service";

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

interface BannerState {
  tone: "success" | "error";
  text: string;
}

const STATUS_BADGE: Record<
  AutomationLogEntry["status"],
  { label: string; className: string }
> = {
  SUCCESS: {
    label: "Completed",
    className: "bg-[#B6F527]/80 text-[#0A0B0E] border-[#0A0B0E]/15",
  },
  BLOCKED_GUARDRAIL: {
    label: "Blocked",
    className: "bg-[#FFF1F3] text-[#9F1239] border-[#FB7185]/45",
  },
  ERROR: {
    label: "Failed",
    className: "bg-[#FB7185] text-white border-[#FB7185]",
  },
};

export function AutomationAuditLogView() {
  const [rules, setRules] = useState<AutomationRuleItem[]>([]);
  const [logs, setLogs] = useState<AutomationLogEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isKillSwitchActive, setIsKillSwitchActive] = useState(false);
  const [banner, setBanner] = useState<BannerState | null>(null);

  const [ruleName, setRuleName] = useState("");
  const [matchField, setMatchField] = useState<"subject" | "senderEmail">("subject");
  const [matchText, setMatchText] = useState("");
  const [actionType, setActionType] = useState<
    "SAFE_AUTO_SEND" | "GENERATE_AI_DRAFT" | "AUTO_ARCHIVE"
  >("SAFE_AUTO_SEND");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isTogglingKill, setIsTogglingKill] = useState(false);

  const nameId = useId();
  const fieldId = useId();
  const keywordId = useId();
  const keywordErrorId = useId();
  const actionId = useId();

  const fetchState = useCallback(async () => {
    const state = await getAutomationStateAction();
    return state;
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const state = await fetchState();
        if (!active) return;
        setRules(state.rules);
        setLogs(state.logs);
        setIsKillSwitchActive(state.isKillSwitchActive);
      } catch (err) {
        console.warn("[Automation] Failed to load state:", err);
        if (active) {
          setBanner({
            tone: "error",
            text: "Could not load automation rules. Check your session and try refreshing.",
          });
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [fetchState]);

  const reloadData = async () => {
    setIsLoading(true);
    try {
      const state = await fetchState();
      setRules(state.rules);
      setLogs(state.logs);
      setIsKillSwitchActive(state.isKillSwitchActive);
    } catch (err) {
      console.warn("[Automation] Failed to refresh state:", err);
      setBanner({ tone: "error", text: "Failed to refresh automation state." });
    } finally {
      setIsLoading(false);
    }
  };

  const createPresetOrRule = async (payload: {
    name: string;
    description: string;
    conditions: RuleCondition[];
    actions: RuleAction[];
  }) => {
    setIsSaving(true);
    setBanner(null);
    setFieldError(null);
    try {
      const res = await createAutomationRuleAction(payload);
      if (res.success) {
        setBanner({ tone: "success", text: `Rule activated: ${payload.name}` });
        setRuleName("");
        setMatchText("");
        await reloadData();
      } else {
        setBanner({ tone: "error", text: res.error || "Could not create rule." });
      }
    } catch {
      setBanner({ tone: "error", text: "Network error while saving rule. Try again." });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCustomSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmed = matchText.trim();
    if (!trimmed) {
      setFieldError("Enter a keyword or sender domain before adding a rule.");
      return;
    }
    if (trimmed.length < 2) {
      setFieldError("Match text must be at least 2 characters.");
      return;
    }
    setFieldError(null);
    void createPresetOrRule({
      name: ruleName.trim() || `Handle "${trimmed}"`,
      description: `When ${matchField === "subject" ? "subject" : "sender"} contains "${trimmed}"`,
      conditions: [{ field: matchField, operator: "CONTAINS", value: trimmed }],
      actions: [{ type: actionType, parameters: { tone: "concise" } }],
    });
  };

  const toggleRule = async (id: string, isActive: boolean) => {
    try {
      const res = await toggleAutomationRuleAction(id, !isActive);
      if (!res.success) {
        setBanner({ tone: "error", text: res.error || "Could not update rule." });
        return;
      }
      await reloadData();
    } catch {
      setBanner({ tone: "error", text: "Failed to update rule status." });
    }
  };

  const deleteRule = async (id: string, name: string) => {
    try {
      const res = await deleteAutomationRuleAction(id);
      if (!res.success) {
        setBanner({ tone: "error", text: res.error || "Could not delete rule." });
        return;
      }
      setBanner({ tone: "success", text: `Deleted rule: ${name}` });
      await reloadData();
    } catch {
      setBanner({ tone: "error", text: "Failed to delete rule." });
    }
  };

  const toggleKillSwitch = async () => {
    setIsTogglingKill(true);
    try {
      const json = await toggleKillSwitchAction(!isKillSwitchActive);
      if (json.success) {
        setIsKillSwitchActive(json.isKillSwitchActive);
        setBanner({ tone: "success", text: json.message });
      }
    } catch {
      setBanner({ tone: "error", text: "Could not change global pause state." });
    } finally {
      setIsTogglingKill(false);
    }
  };

  const activeRuleCount = rules.filter((r) => r.isActive).length;

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto space-y-8 w-full">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-4 border-b border-[#0A0B0E]/10">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#0A0B0E] px-3 py-1 text-[11px] font-medium text-[#F1F2F8]">
            <span
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: isKillSwitchActive ? "#FB7185" : "#B6F527",
              }}
            />
            <span>
              {isKillSwitchActive
                ? "All rules paused"
                : `${activeRuleCount} active ${activeRuleCount === 1 ? "rule" : "rules"}`}
            </span>
          </div>
          <h1 className="text-3xl md:text-4xl font-semibold tracking-[-0.035em] leading-[1.06] text-[#0A0B0E]">
            Auto-reply &amp; rules studio
          </h1>
          <p className="text-sm text-[var(--text-secondary)] max-w-xl">
            Set how Priora handles routine messages: draft replies automatically, send safe
            auto-replies after a 60-second grace window, or archive newsletters.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={reloadData}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-full glass-panel border border-[#0A0B0E]/12 px-4 py-2.5 text-xs font-medium text-[#0A0B0E] hover:bg-white/80 transition-colors cursor-pointer disabled:opacity-60 focus-ring"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={toggleKillSwitch}
            disabled={isTogglingKill}
            className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 focus-ring ${
              isKillSwitchActive
                ? "bg-[#B6F527] text-[#0A0B0E] hover:bg-[#a8e51f]"
                : "bg-[#0A0B0E] text-[#F1F2F8] hover:bg-[#FB7185] hover:text-white"
            }`}
          >
            <Power className="h-3.5 w-3.5" />
            <span>{isKillSwitchActive ? "Resume" : "Pause All"}</span>
          </button>
        </div>
      </header>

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

      {/* 1. One-Click Presets */}
      <section className="space-y-3">
        <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-[#0A0B0E]">
          One-click presets
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() =>
              void createPresetOrRule({
                name: "Auto-Draft Action Replies",
                description: "Prepares a reply draft when an email requires action.",
                conditions: [{ field: "category", operator: "EQUALS", value: "action_required" }],
                actions: [{ type: "GENERATE_AI_DRAFT", parameters: { tone: "concise" } }],
              })
            }
            disabled={isSaving}
            className="group glass-card rounded-3xl p-6 text-left border border-[#0A0B0E]/10 hover:border-[#1638FF] transition-colors cursor-pointer disabled:opacity-60 focus-ring flex flex-col justify-between gap-5"
          >
            <div className="flex items-start justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1638FF] text-white">
                <Sparkles className="h-4 w-4" />
              </div>
              <ArrowUpRight className="h-4 w-4 text-[var(--text-muted)] group-hover:text-[#1638FF] transition-colors" />
            </div>
            <div className="space-y-1.5">
              <p className="text-sm font-semibold tracking-[-0.015em] text-[#0A0B0E]">
                Auto-Draft Action Replies
              </p>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Pre-writes a concise reply draft whenever a thread asks for a response.
              </p>
            </div>
            <span className="text-[11px] font-medium text-[#1638FF]">Activate preset</span>
          </button>

          <button
            type="button"
            onClick={() =>
              void createPresetOrRule({
                name: "Safe Auto-Reply (60s Grace)",
                description: "Queues a reply with a 60-second cancel window for scheduling mail.",
                conditions: [{ field: "subject", operator: "CONTAINS", value: "meeting" }],
                actions: [{ type: "SAFE_AUTO_SEND", parameters: { tone: "friendly" } }],
              })
            }
            disabled={isSaving}
            className="group glass-card rounded-3xl p-6 text-left border border-[#0A0B0E]/10 hover:border-[#0A0B0E] transition-colors cursor-pointer disabled:opacity-60 focus-ring flex flex-col justify-between gap-5"
          >
            <div className="flex items-start justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#B6F527] text-[#0A0B0E]">
                <Mail className="h-4 w-4" />
              </div>
              <ArrowUpRight className="h-4 w-4 text-[var(--text-muted)] group-hover:text-[#0A0B0E] transition-colors" />
            </div>
            <div className="space-y-1.5">
              <p className="text-sm font-semibold tracking-[-0.015em] text-[#0A0B0E]">
                Safe Auto-Reply (60s Grace)
              </p>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Sends replies to matching threads after a 60s window while blocking bots and urgent
                issues.
              </p>
            </div>
            <span className="text-[11px] font-medium text-[#0A0B0E]">Activate preset</span>
          </button>

          <button
            type="button"
            onClick={() =>
              void createPresetOrRule({
                name: "Auto-Archive Newsletters",
                description: "Archives promotional or newsletter emails automatically.",
                conditions: [{ field: "category", operator: "EQUALS", value: "newsletter" }],
                actions: [{ type: "AUTO_ARCHIVE" }],
              })
            }
            disabled={isSaving}
            className="group glass-card rounded-3xl p-6 text-left border border-[#0A0B0E]/10 hover:border-[#0A0B0E] transition-colors cursor-pointer disabled:opacity-60 focus-ring flex flex-col justify-between gap-5"
          >
            <div className="flex items-start justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0A0B0E] text-[#2EE8E8]">
                <Zap className="h-4 w-4" />
              </div>
              <ArrowUpRight className="h-4 w-4 text-[var(--text-muted)] group-hover:text-[#0A0B0E] transition-colors" />
            </div>
            <div className="space-y-1.5">
              <p className="text-sm font-semibold tracking-[-0.015em] text-[#0A0B0E]">
                Auto-Archive Newsletters
              </p>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Moves recurring newsletters and updates out of your main inbox automatically.
              </p>
            </div>
            <span className="text-[11px] font-medium text-[#0A0B0E]">Activate preset</span>
          </button>
        </div>
      </section>

      {/* 2. Custom Rule Builder */}
      <section className="glass-card rounded-3xl p-6 md:p-7 border border-[#0A0B0E]/10 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-[#0A0B0E]">
              Create custom rule
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Match a subject keyword or sender domain, then pick an automatic action.
            </p>
          </div>
        </div>

        <form onSubmit={handleCustomSubmit} noValidate className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-3 space-y-1.5">
              <label htmlFor={nameId} className="block text-[11px] font-medium text-[var(--text-secondary)]">
                Rule name
              </label>
              <input
                id={nameId}
                type="text"
                placeholder="Client intro reply"
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                className="w-full rounded-xl border border-[#0A0B0E]/12 bg-white/75 px-3.5 py-2.5 text-xs text-[#0A0B0E] placeholder:text-[var(--text-muted)] focus-ring"
              />
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor={fieldId} className="block text-[11px] font-medium text-[var(--text-secondary)]">
                Match field
              </label>
              <select
                id={fieldId}
                value={matchField}
                onChange={(e) => setMatchField(e.target.value as "subject" | "senderEmail")}
                className="w-full rounded-xl border border-[#0A0B0E]/12 bg-white/75 px-3 py-2.5 text-xs text-[#0A0B0E] focus-ring"
              >
                <option value="subject">Subject has</option>
                <option value="senderEmail">Sender has</option>
              </select>
            </div>

            <div className="md:col-span-3 space-y-1.5">
              <label htmlFor={keywordId} className="block text-[11px] font-medium text-[var(--text-secondary)]">
                Keyword or domain
              </label>
              <input
                id={keywordId}
                type="text"
                required
                aria-invalid={fieldError ? "true" : undefined}
                aria-describedby={fieldError ? keywordErrorId : undefined}
                placeholder="invoice or @acme.com"
                value={matchText}
                onChange={(e) => {
                  setMatchText(e.target.value);
                  if (fieldError) setFieldError(null);
                }}
                className={`w-full rounded-xl border bg-white/75 px-3.5 py-2.5 text-xs text-[#0A0B0E] placeholder:text-[var(--text-muted)] focus-ring ${
                  fieldError ? "border-[#FB7185]" : "border-[#0A0B0E]/12"
                }`}
              />
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label htmlFor={actionId} className="block text-[11px] font-medium text-[var(--text-secondary)]">
                Action
              </label>
              <select
                id={actionId}
                value={actionType}
                onChange={(e) =>
                  setActionType(
                    e.target.value as "SAFE_AUTO_SEND" | "GENERATE_AI_DRAFT" | "AUTO_ARCHIVE"
                  )
                }
                className="w-full rounded-xl border border-[#0A0B0E]/12 bg-white/75 px-3 py-2.5 text-xs text-[#0A0B0E] focus-ring"
              >
                <option value="SAFE_AUTO_SEND">Auto-Reply</option>
                <option value="GENERATE_AI_DRAFT">AI Draft</option>
                <option value="AUTO_ARCHIVE">Archive</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={isSaving}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0A0B0E] hover:bg-[#1638FF] px-4 py-2.5 text-xs font-medium text-[#F1F2F8] transition-colors cursor-pointer disabled:opacity-60 focus-ring"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{isSaving ? "Saving..." : "Add Rule"}</span>
              </button>
            </div>
          </div>

          {fieldError && (
            <p id={keywordErrorId} role="alert" className="text-xs text-[#9F1239] font-medium">
              {fieldError}
            </p>
          )}
        </form>
      </section>

      {/* 3. Active Rules & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 glass-card rounded-3xl p-6 border border-[#0A0B0E]/10 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-[#0A0B0E]">
              Active rules
            </h2>
            <span className="rounded-full border border-[#0A0B0E]/10 bg-white/60 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-[var(--text-secondary)]">
              {rules.length}
            </span>
          </div>

          {rules.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#0A0B0E]/15 bg-white/40 p-7 text-center space-y-1">
              <p className="text-xs font-medium text-[#0A0B0E]">No rules configured yet</p>
              <p className="text-[11px] text-[var(--text-muted)]">
                Pick a preset above or build a custom rule to start automating triage.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#0A0B0E]/8 rounded-2xl border border-[#0A0B0E]/10 bg-white/55 overflow-hidden">
              {rules.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between px-4 py-3.5 gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-semibold text-[#0A0B0E] truncate">{r.name}</p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate tabular-nums">
                      {r.description || "Custom rule"} &middot; {r.totalTriggered} runs
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => void toggleRule(r.id, r.isActive)}
                      aria-pressed={r.isActive}
                      aria-label={`${r.isActive ? "Pause" : "Enable"} ${r.name}`}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium border transition-colors cursor-pointer focus-ring ${
                        r.isActive
                          ? "bg-[#0A0B0E] text-[#F1F2F8] border-[#0A0B0E]"
                          : "bg-white/70 text-[var(--text-secondary)] border-[#0A0B0E]/12 hover:border-[#0A0B0E]/30"
                      }`}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: r.isActive ? "#B6F527" : "#94A3B8",
                        }}
                      />
                      <span>{r.isActive ? "Active" : "Paused"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void deleteRule(r.id, r.name)}
                      aria-label={`Delete ${r.name}`}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[#FFF1F3] hover:text-[#9F1239] transition-colors cursor-pointer focus-ring"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="lg:col-span-6 glass-card rounded-3xl p-6 border border-[#0A0B0E]/10 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-[#0A0B0E]">
              Recent activity
            </h2>
            <span className="rounded-full border border-[#0A0B0E]/10 bg-white/60 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-[var(--text-secondary)]">
              {logs.length}
            </span>
          </div>

          {logs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#0A0B0E]/15 bg-white/40 p-7 text-center space-y-1">
              <p className="text-xs font-medium text-[#0A0B0E]">No executions recorded</p>
              <p className="text-[11px] text-[var(--text-muted)]">
                Actions taken or blocked by safety checks will appear here.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#0A0B0E]/8 rounded-2xl border border-[#0A0B0E]/10 bg-white/55 overflow-hidden">
              {logs.slice(0, 8).map((log) => {
                const badge = STATUS_BADGE[log.status] ?? STATUS_BADGE.ERROR;
                return (
                  <li
                    key={log.id}
                    className="flex items-center justify-between px-4 py-3.5 gap-3"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      {log.status === "SUCCESS" ? (
                        <CheckCircle2 className="h-4 w-4 text-[#0A0B0E] mt-0.5 shrink-0" />
                      ) : (
                        <ShieldAlert className="h-4 w-4 text-[#FB7185] mt-0.5 shrink-0" />
                      )}
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-xs font-medium text-[#0A0B0E] truncate">
                          {log.emailSubject || log.rule?.name || "Automated Rule"}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] truncate">
                          {log.actionExecuted} &middot; {log.senderEmail || "System"}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      <span className="text-[10px] tabular-nums text-[var(--text-muted)]">
                        {new Date(log.createdAt).toLocaleTimeString([], {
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
    </div>
  );
}
