"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";

const STEPS = [
  "Verifying session credentials with Better Auth",
  "Retrieving active threads from local PostgreSQL dataset",
  "Synthesizing Executive Briefing & urgency indexes",
  "Preparing inbox workspace",
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = React.useState(0);

  React.useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("priora-demo-session", "true");
    }

    const timer1 = setTimeout(() => setStep(1), 600);
    const timer2 = setTimeout(() => setStep(2), 1200);
    const timer3 = setTimeout(() => setStep(3), 1800);
    const timer4 = setTimeout(() => {
      router.push("/dashboard");
    }, 2400);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      clearTimeout(timer3);
      clearTimeout(timer4);
    };
  }, [router]);

  const progressPct = Math.min(100, Math.round(((step + 1) / STEPS.length) * 100));

  return (
    <div className="relative z-0 flex min-h-screen w-full flex-col items-center justify-center bg-[#F1F2F8] p-6 text-[#0A0B0E]">
      {/* Subtle architectural crosshair markers */}
      <div className="pointer-events-none fixed inset-x-8 top-8 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.24em] text-[#0A0B0E]/40" aria-hidden="true">
        <span>+</span>
        <span>PRIORA • WORKSPACE BOOT</span>
        <span>+</span>
      </div>

      <div className="relative w-full max-w-[420px] rounded-[28px] border border-[#0A0B0E]/10 bg-white p-8 sm:p-9 shadow-[0_28px_64px_-24px_rgba(10,11,14,0.14)] space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0A0B0E]">
            <span className="h-3 w-3 rounded-full bg-[#B6F527] animate-pulse" />
          </div>
          <span className="rounded-full bg-[#F1F2F8] px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#1638FF]">
            {progressPct}%
          </span>
        </div>

        <div className="space-y-1.5">
          <h1 className="font-sans text-2xl font-medium tracking-[-0.035em] text-[#0A0B0E]">
            Initializing Workstation
          </h1>
          <p className="text-sm text-[#4C4F5C]">
            Loading your 15-day executive dataset...
          </p>
        </div>

        {/* Crisp Progress Bar */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#0A0B0E]/8">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#1638FF] via-[#2EE8E8] to-[#B6F527] transition-all duration-500 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Step List */}
        <div className="space-y-3 pt-1">
          {STEPS.map((text, idx) => {
            const isDone = idx < step;
            const isCurrent = idx === step;

            return (
              <div key={text} className="flex items-center gap-3 text-xs">
                {isDone ? (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#0A0B0E] text-[#B6F527]">
                    <Check className="h-3 w-3" />
                  </span>
                ) : isCurrent ? (
                  <span className="relative flex h-5 w-5 shrink-0 items-center justify-center">
                    <span className="h-5 w-5 rounded-full border-2 border-[#1638FF]/25 border-t-[#1638FF] animate-spin" />
                  </span>
                ) : (
                  <span className="h-5 w-5 shrink-0 rounded-full border border-[#0A0B0E]/15 bg-[#F1F2F8]" />
                )}
                <span
                  className={
                    isDone
                      ? "text-[#0A0B0E] font-medium"
                      : isCurrent
                      ? "text-[#1638FF] font-medium"
                      : "text-[#6B6E7B]"
                  }
                >
                  {text}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="pointer-events-none fixed inset-x-8 bottom-8 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.24em] text-[#0A0B0E]/40" aria-hidden="true">
        <span>+</span>
        <span>+</span>
      </div>
    </div>
  );
}
