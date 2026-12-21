"use client";

import React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { MOCK_EXECUTIVE_USER } from "@/lib/mock-data";
import { RefreshCw, LogOut, Sun, Palette, SlidersHorizontal, Layers } from "lucide-react";
import { useTheme, AccentTheme } from "@/components/theme-provider";
import { authClient, useSession } from "@/lib/auth-client";
import { clearClientCache } from "@/lib/client-cache";

const ACCENT_PRESETS: Array<{
  id: AccentTheme;
  label: string;
  desc: string;
  swatch: string;
  badge?: string;
}> = [
  { id: "alabaster", label: "Studio White", desc: "Porcelain & cobalt", swatch: "from-[#EAF2FF] to-[#0071E3]" },
  { id: "lavender", label: "Velvet Dusk", desc: "Soft lilac & iris", swatch: "from-[#F3EEFF] to-[#7C3AED]" },
  { id: "pink", label: "Sakura Silk", desc: "Warm blush & rose", swatch: "from-[#FDF2F8] to-[#DB2777]" },
  { id: "hello-kitty", label: "Kawaii Ribbon", desc: "Strawberry cream & pearl", swatch: "from-[#FFE4F0] to-[#EC4899]", badge: "🎀" },
  { id: "cars", label: "Apex Rosso", desc: "Titanium & racing red", swatch: "from-[#E2E8F0] to-[#DC2626]", badge: "🏎️" },
];

export default function SettingsPage() {
  const router = useRouter();
  const [isSyncing, setIsSyncing] = React.useState(false);
  const { theme, setTheme, accentTheme, setAccentTheme, glassIntensity, setGlassIntensity } = useTheme();
  const { data: session } = useSession();

  const activeUser = session?.user
    ? {
        name: session.user.name || MOCK_EXECUTIVE_USER.name,
        email: session.user.email || MOCK_EXECUTIVE_USER.email,
        avatarUrl: session.user.image || MOCK_EXECUTIVE_USER.avatarUrl,
      }
    : MOCK_EXECUTIVE_USER;

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch("/api/gmail/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force: true }),
      });
      if (res.ok) {
        window.dispatchEvent(new CustomEvent("priora-email-synced"));
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSignOut = async () => {
    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem("priora-demo-session");
        clearClientCache();
      }
      await authClient.signOut();
    } finally {
      router.push("/login");
    }
  };

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto space-y-6 animate-enter">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
          Appearance & Account
        </h2>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Tune liquid glass depth, surface tone, and your connected mailbox.
        </p>
      </div>

      {/* Liquid Glass Intensity Meter with Live Visual Preview */}
      <section className="glass-card rounded-3xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)]">
              <SlidersHorizontal className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">Liquid Glass Intensity</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Slide to morph every card from crisp matte paper to translucent glass.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-[var(--accent-primary-subtle)] border border-[var(--accent-primary-border)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)]">
            {glassIntensity}%
          </span>
        </div>

        {/* Live Refraction Preview Strip */}
        <div className="relative h-20 rounded-2xl overflow-hidden border border-[var(--border-subtle)] flex items-center justify-center">
          <div className="absolute -left-6 -top-6 h-24 w-24 rounded-full bg-[var(--accent-primary)]/45 blur-md" />
          <div className="absolute left-1/3 top-2 h-20 w-28 rounded-full bg-pink-400/45 blur-md" />
          <div className="absolute right-6 -bottom-4 h-24 w-24 rounded-full bg-violet-400/45 blur-md" />
          <div className="relative z-10 glass-panel rounded-xl px-5 py-2.5 text-xs font-medium text-[var(--text-primary)]">
            Live Glass Preview — {Math.round((glassIntensity / 100) * 34)}px blur
          </div>
        </div>

        <div className="space-y-2">
          <input
            type="range"
            min={0}
            max={100}
            value={glassIntensity}
            onChange={(e) => setGlassIntensity(Number(e.target.value))}
            aria-label="Liquid Glass Intensity"
            className="w-full accent-[var(--accent-primary)] cursor-pointer"
          />
          <div className="flex justify-between text-[11px] text-[var(--text-muted)]">
            <span>Matte Solid (0%)</span>
            <span>Balanced Frost (65%)</span>
            <span>Liquid Glass (100%)</span>
          </div>
        </div>
      </section>

      {/* Surface Tone & Themes */}
      <section className="glass-card rounded-3xl p-6 space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center space-x-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--status-ai-subtle)] text-[var(--status-ai)]">
              <Palette className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold">Themes & Surface Tone</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Switch between Light or Titanium Gray and pick your finish.
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-1 space-x-1">
            {[
              { id: "light", label: "Light", icon: Sun },
              { id: "gray", label: "Titanium Gray", icon: Layers },
            ].map((m) => {
              const Icon = m.icon;
              const selected = theme === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setTheme(m.id as "light" | "gray")}
                  className={`inline-flex items-center space-x-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    selected
                      ? "bg-[var(--accent-primary)] text-white"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {ACCENT_PRESETS.map((preset) => {
            const active = accentTheme === preset.id;
            return (
              <button
                key={preset.id}
                onClick={() => setAccentTheme(preset.id)}
                className={`flex items-center space-x-3 rounded-2xl p-3.5 text-left border transition-all cursor-pointer focus-ring ${
                  active
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary-subtle)] shadow-xs"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 hover:bg-[var(--bg-surface-hover)]"
                }`}
              >
                <span
                  className={`h-9 w-9 rounded-xl bg-gradient-to-br ${preset.swatch} shrink-0 flex items-center justify-center text-sm shadow-xs`}
                >
                  {preset.badge || ""}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {preset.label}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] truncate">{preset.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Connected Mailbox */}
      <section className="glass-card rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-primary-subtle)] text-[var(--accent-primary)] text-sm font-semibold overflow-hidden">
            {activeUser.avatarUrl ? (
              <Image
                src={activeUser.avatarUrl}
                alt={activeUser.name}
                width={40}
                height={40}
                unoptimized
                className="h-full w-full object-cover"
              />
            ) : (
              activeUser.name.charAt(0)
            )}
          </div>
          <div>
            <p className="text-sm font-semibold">{activeUser.name}</p>
            <p className="text-xs text-[var(--text-secondary)]">{activeUser.email}</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleSync}
            disabled={isSyncing}
            className="inline-flex items-center space-x-1.5 rounded-full glass-panel px-4 py-2 text-xs font-medium hover:bg-[var(--bg-surface-hover)] cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin text-[var(--accent-primary)]" : ""}`} />
            <span>{isSyncing ? "Syncing..." : "Sync Now"}</span>
          </button>

          <button
            onClick={handleSignOut}
            className="inline-flex items-center space-x-1.5 rounded-full bg-[var(--status-urgent-subtle)] px-4 py-2 text-xs font-medium text-[var(--status-urgent)] hover:opacity-90 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </section>
    </div>
  );
}
