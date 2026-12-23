"use client";

import React, { useId, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { MOCK_EXECUTIVE_USER } from "@/lib/mock-data";
import {
  RefreshCw,
  LogOut,
  Sun,
  Palette,
  SlidersHorizontal,
  Layers,
  Check,
} from "lucide-react";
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
  {
    id: "alabaster",
    label: "Studio White",
    desc: "Porcelain and cobalt",
    swatch: "from-[#F1F2F8] via-[#DCE7FF] to-[#1638FF]",
  },
  {
    id: "lavender",
    label: "Velvet Dusk",
    desc: "Soft lilac and iris",
    swatch: "from-[#F3EEFF] via-[#DDD2FC] to-[#7C3AED]",
  },
  {
    id: "pink",
    label: "Sakura Silk",
    desc: "Warm blush and rose",
    swatch: "from-[#FDF2F8] via-[#FBCFE8] to-[#DB2777]",
  },
  {
    id: "hello-kitty",
    label: "Kawaii Ribbon",
    desc: "Strawberry cream and pearl",
    swatch: "from-[#FFE4F0] via-[#F9A8D4] to-[#EC4899]",
    badge: "🎀",
  },
  {
    id: "cars",
    label: "Apex Rosso",
    desc: "Titanium and racing red",
    swatch: "from-[#E2E8F0] via-[#CBD5E1] to-[#DC2626]",
    badge: "🏎️",
  },
];

export default function SettingsPage() {
  const router = useRouter();
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const {
    theme,
    setTheme,
    accentTheme,
    setAccentTheme,
    glassIntensity,
    setGlassIntensity,
  } = useTheme();
  const { data: session } = useSession();
  const sliderId = useId();

  const blurPx = Math.round((glassIntensity / 100) * 34);

  const activeUser = session?.user
    ? {
        name: session.user.name || MOCK_EXECUTIVE_USER.name,
        email: session.user.email || MOCK_EXECUTIVE_USER.email,
        avatarUrl: session.user.image || MOCK_EXECUTIVE_USER.avatarUrl,
      }
    : MOCK_EXECUTIVE_USER;

  const handleSync = async () => {
    setIsSyncing(true);
    setSyncNotice(null);
    try {
      const res = await fetch("/api/gmail/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force: true }),
      });
      if (res.ok) {
        window.dispatchEvent(new CustomEvent("priora-email-synced"));
        setSyncNotice("Mailbox synced.");
      } else {
        setSyncNotice("Sync could not complete.");
      }
    } catch {
      setSyncNotice("Network error during sync.");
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
    <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-7">
      {/* Header */}
      <header className="pb-4 border-b border-[#0A0B0E]/10">
        <h1 className="text-3xl md:text-4xl font-semibold tracking-[-0.035em] leading-[1.06] text-[#0A0B0E]">
          Appearance &amp; account
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1.5 max-w-xl">
          Tune liquid glass depth, surface tone, palette finish, and your connected mailbox.
        </p>
      </header>

      {/* Liquid Glass Intensity */}
      <section className="glass-card rounded-3xl p-6 md:p-7 border border-[#0A0B0E]/10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#0A0B0E] text-[#B6F527]">
              <SlidersHorizontal className="h-4 w-4" />
            </div>
            <div>
              <label
                htmlFor={sliderId}
                className="block text-[15px] font-semibold tracking-[-0.02em] text-[#0A0B0E]"
              >
                Liquid Glass Intensity
              </label>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Adjust every panel from opaque matte paper to translucent frosted glass.
              </p>
            </div>
          </div>

          <span className="self-start sm:self-center inline-flex items-center gap-2 rounded-full bg-[#0A0B0E] px-3.5 py-1.5 text-xs font-semibold tabular-nums text-[#F1F2F8]">
            <span className="h-2 w-2 rounded-full bg-[#B6F527]" />
            <span>{glassIntensity}%</span>
          </span>
        </div>

        {/* Studio Obsidian Refraction Preview Stage */}
        <div className="relative h-28 rounded-2xl overflow-hidden border border-white/10 bg-[#0B0D0C] flex items-center justify-center">
          <div className="absolute -left-6 -top-8 h-36 w-44 rounded-full bg-[#1638FF] blur-xl opacity-85" />
          <div className="absolute left-1/3 -bottom-12 h-36 w-44 rounded-full bg-[#B6F527] blur-xl opacity-75" />
          <div className="absolute right-8 -top-6 h-32 w-36 rounded-full bg-[#2EE8E8] blur-xl opacity-75" />
          <div
            style={{
              backdropFilter: `blur(${blurPx}px) saturate(${Math.round(100 + (glassIntensity / 100) * 115)}%)`,
              WebkitBackdropFilter: `blur(${blurPx}px) saturate(${Math.round(100 + (glassIntensity / 100) * 115)}%)`,
              backgroundColor: `rgba(255, 255, 255, ${(0.95 - (glassIntensity / 100) * 0.72).toFixed(2)})`,
            }}
            className="relative z-10 rounded-2xl px-6 py-3 flex items-center gap-3 text-xs font-semibold text-[#0A0B0E] border border-white/50 shadow-lg transition-all"
          >
            <span className="h-2 w-2 rounded-full bg-[#0A0B0E]" />
            <span className="tabular-nums">Live Glass &mdash; {blurPx}px blur</span>
          </div>
        </div>

        <div className="space-y-2.5">
          <input
            id={sliderId}
            type="range"
            min={0}
            max={100}
            value={glassIntensity}
            aria-valuetext={`${glassIntensity}% — ${blurPx}px blur`}
            onChange={(e) => setGlassIntensity(Number(e.target.value))}
            style={{
              background: `linear-gradient(to right, #0A0B0E ${glassIntensity}%, rgba(10,11,14,0.14) ${glassIntensity}%)`,
            }}
            className="w-full h-1.5 rounded-full appearance-none cursor-pointer focus-ring [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#0A0B0E] [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#B6F527] [&::-webkit-slider-thumb]:shadow-sm [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-[#0A0B0E] [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-[#B6F527] [&::-moz-range-thumb]:shadow-sm"
          />
          <div className="flex justify-between text-[11px] font-medium tabular-nums text-[var(--text-muted)]">
            <span>Matte Solid (0%)</span>
            <span>Balanced Frost (65%)</span>
            <span>Liquid Glass (100%)</span>
          </div>
        </div>
      </section>

      {/* Surface Tone & Themes */}
      <section className="glass-card rounded-3xl p-6 md:p-7 border border-[#0A0B0E]/10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#1638FF] text-white">
              <Palette className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-[#0A0B0E]">
                Surface tone &amp; theme finish
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Choose Light or Titanium Gray, then pick one of five studio finishes.
              </p>
            </div>
          </div>

          <div
            className="inline-flex self-start sm:self-center rounded-full border border-[#0A0B0E]/12 bg-white/55 p-1 gap-1"
            role="group"
            aria-label="Surface tone"
          >
            {[
              { id: "light", label: "Light", icon: Sun },
              { id: "gray", label: "Titanium Gray", icon: Layers },
            ].map((m) => {
              const Icon = m.icon;
              const selected = theme === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setTheme(m.id as "light" | "gray")}
                  aria-pressed={selected}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer focus-ring ${
                    selected
                      ? "bg-[#0A0B0E] text-[#F1F2F8]"
                      : "text-[var(--text-secondary)] hover:text-[#0A0B0E]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {ACCENT_PRESETS.map((preset) => {
            const active = accentTheme === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setAccentTheme(preset.id)}
                aria-pressed={active}
                className={`relative flex items-center gap-3.5 rounded-2xl p-4 text-left border transition-all cursor-pointer focus-ring ${
                  active
                    ? "border-[#0A0B0E] bg-white/90"
                    : "border-[#0A0B0E]/10 bg-white/45 hover:bg-white/75 hover:border-[#0A0B0E]/25"
                }`}
              >
                <span
                  className={`h-10 w-10 rounded-xl bg-gradient-to-br ${preset.swatch} shrink-0 flex items-center justify-center text-base border border-black/8`}
                >
                  {preset.badge || ""}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold tracking-[-0.01em] text-[#0A0B0E] truncate">
                    {preset.label}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                    {preset.desc}
                  </p>
                </div>
                {active && (
                  <span
                    aria-hidden="true"
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0A0B0E] text-[#B6F527]"
                  >
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Connected Mailbox */}
      <section className="glass-card rounded-3xl p-6 md:p-7 border border-[#0A0B0E]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4 min-w-0">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#0A0B0E] text-[#F1F2F8] text-sm font-semibold overflow-hidden border border-[#0A0B0E]/12">
            {activeUser.avatarUrl ? (
              <Image
                src={activeUser.avatarUrl}
                alt={activeUser.name}
                width={48}
                height={48}
                unoptimized
                className="h-full w-full object-cover"
              />
            ) : (
              activeUser.name.charAt(0)
            )}
          </div>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold tracking-[-0.015em] text-[#0A0B0E] truncate">
              {activeUser.name}
            </p>
            <p className="text-xs text-[var(--text-secondary)] truncate">{activeUser.email}</p>
            {syncNotice && (
              <p role="status" className="text-[11px] font-medium text-[#1638FF] mt-1">
                {syncNotice}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleSync}
            disabled={isSyncing}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0A0B0E] hover:bg-[#1638FF] px-4 py-2.5 text-xs font-medium text-[#F1F2F8] transition-colors cursor-pointer disabled:opacity-60 focus-ring"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`} />
            <span>{isSyncing ? "Syncing..." : "Sync Now"}</span>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#FB7185]/45 bg-[#FFF1F3] hover:bg-[#FB7185] hover:text-white px-4 py-2.5 text-xs font-medium text-[#9F1239] transition-colors cursor-pointer focus-ring"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </section>
    </div>
  );
}
