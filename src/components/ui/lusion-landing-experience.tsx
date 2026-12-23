"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, ArrowUpRight, Check, Sparkles, ShieldCheck, Clock, Zap } from "lucide-react";

const LusionHeroStage = dynamic(
  () => import("@/components/ui/lusion-hero-stage").then((m) => m.LusionHeroStage),
  {
    ssr: false,
    loading: () => (
      <div className="relative h-full w-full overflow-hidden rounded-[28px] bg-[#0B0D0C]">
        <div
          className="absolute inset-0 opacity-70 animate-pulse"
          style={{
            background:
              "radial-gradient(circle at 30% 40%, rgba(182, 245, 39, 0.16), transparent 46%), radial-gradient(circle at 72% 58%, rgba(22, 56, 255, 0.22), transparent 50%)",
          }}
        />
      </div>
    ),
  }
);

const LusionCinemaOrb = dynamic(
  () => import("@/components/ui/lusion-cinema-orb").then((m) => m.LusionCinemaOrb),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full bg-[#050507] flex items-center justify-center">
        <div className="h-[340px] w-[340px] rounded-full bg-[#1638FF]/12 blur-3xl animate-pulse" />
      </div>
    ),
  }
);

function CrosshairRail({ label }: { label?: string }) {
  return (
    <div
      className="flex items-center justify-between py-6 text-[#0A0B0E]/45 select-none"
      aria-hidden="true"
    >
      <span className="font-mono text-xs font-light">+</span>
      <span className="hidden sm:inline font-mono text-xs font-light">+</span>
      {label ? (
        <span className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#4C4F5C]">
          {label}
        </span>
      ) : (
        <span className="h-px w-24 bg-[#0A0B0E]/12" />
      )}
      <span className="hidden sm:inline font-mono text-xs font-light">+</span>
      <span className="font-mono text-xs font-light">+</span>
    </div>
  );
}

function TiltCard({
  children,
  className = "",
  maxTilt = 6,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const glareRef = useRef<HTMLDivElement | null>(null);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * maxTilt * 2;
    const ry = (px - 0.5) * maxTilt * 2;
    el.style.transform = `perspective(1100px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translate3d(0, -4px, 0)`;
    if (glareRef.current) {
      glareRef.current.style.opacity = "1";
      glareRef.current.style.background = `radial-gradient(circle at ${Math.round(px * 100)}% ${Math.round(py * 100)}%, rgba(255,255,255,0.22), transparent 56%)`;
    }
  };

  const handleLeave = () => {
    const el = ref.current;
    if (el) {
      el.style.transform = "perspective(1100px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)";
    }
    if (glareRef.current) {
      glareRef.current.style.opacity = "0";
    }
  };

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={{
        transformStyle: "preserve-3d",
        transition: "transform 260ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      className={`relative will-change-transform ${className}`}
    >
      {children}
      <div
        ref={glareRef}
        className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300"
        aria-hidden="true"
      />
    </div>
  );
}

function InboxPerspectiveMock() {
  const threads = [
    {
      sender: "Maya Lin",
      subject: "Q4 Board Deck — final sign-off",
      preview: "Updated revenue forecast and hiring plan attached for Thursday.",
      tag: "Urgent",
      tagBg: "bg-[#B6F527] text-[#0A0B0E]",
      time: "9:42 AM",
      active: true,
    },
    {
      sender: "David Okafor",
      subject: "Enterprise renewal terms",
      preview: "Legal cleared the redlines; ready for your counter-signature.",
      tag: "Decision",
      tagBg: "bg-[#1638FF] text-white",
      time: "8:15 AM",
      active: false,
    },
    {
      sender: "Stripe Ops",
      subject: "Weekly payout settled",
      preview: "Transfer completed with zero disputes across active accounts.",
      tag: "Briefed",
      tagBg: "bg-white/12 text-white/75",
      time: "7:04 AM",
      active: false,
    },
  ];

  return (
    <TiltCard maxTilt={5} className="rounded-[28px]">
      <div className="relative overflow-hidden rounded-[28px] border border-[#0A0B0E]/10 bg-[#0D0F12] p-5 sm:p-6 text-white shadow-[0_32px_70px_-24px_rgba(10,11,14,0.42)]">
        {/* Window Top Chrome */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#B6F527]" />
          </div>
          <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/45">
            FOCUS QUEUE • 3 PRIORITY
          </div>
          <div className="flex items-center gap-1.5 rounded-full bg-white/8 px-2.5 py-1 text-[10px] font-medium text-[#B6F527]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#B6F527] animate-pulse" />
            <span>Synced</span>
          </div>
        </div>

        {/* Thread Rows */}
        <div className="mt-4 space-y-2.5">
          {threads.map((t) => (
            <div
              key={t.subject}
              className={`rounded-2xl border p-3.5 sm:p-4 transition-colors ${
                t.active
                  ? "border-[#B6F527]/40 bg-white/[0.07]"
                  : "border-white/[0.06] bg-white/[0.025]"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] ${t.tagBg}`}>
                    {t.tag}
                  </span>
                  <span className="truncate text-xs font-medium text-white/95">
                    {t.sender}
                  </span>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-white/40">
                  {t.time}
                </span>
              </div>
              <p className="mt-2 text-sm font-medium tracking-[-0.015em] text-white">
                {t.subject}
              </p>
              <p className="mt-1 text-xs text-white/55 line-clamp-1">
                {t.preview}
              </p>
            </div>
          ))}
        </div>

        {/* Instant Draft Footer Bar */}
        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-[#1638FF]/35 bg-[#1638FF]/15 px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#2EE8E8]" />
            <span className="truncate text-xs text-white/90">
              Draft ready: &ldquo;Approved slide 14 — let&rsquo;s lock Thursday 10 AM.&rdquo;
            </span>
          </div>
          <span className="shrink-0 rounded-full bg-[#B6F527] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#0A0B0E]">
            Review
          </span>
        </div>
      </div>
    </TiltCard>
  );
}

function MiniatureTriage() {
  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[22px] bg-[#0C0E12] p-6 sm:p-8 text-white">
      <div
        className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full opacity-45 blur-3xl"
        style={{ background: "radial-gradient(circle, #B6F527, transparent 70%)" }}
      />
      <div className="relative flex items-center justify-between">
        <span className="rounded-full border border-white/15 bg-white/6 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-white/75">
          Signal Score 98
        </span>
        <span className="h-2.5 w-2.5 rounded-full bg-[#B6F527] shadow-[0_0_16px_#B6F527]" />
      </div>

      <div className="relative my-auto space-y-2.5 pt-4">
        <div className="flex items-center justify-between rounded-2xl border border-[#B6F527]/50 bg-[#B6F527]/12 px-4 py-3.5 translate-x-0 group-hover:translate-x-1 transition-transform duration-300">
          <div className="flex items-center gap-3">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#B6F527] text-[#0A0B0E]">
              <Zap className="h-3.5 w-3.5" />
            </span>
            <div>
              <div className="text-xs font-semibold text-white">Board Deck Approval</div>
              <div className="text-[10px] text-white/55">Needs reply before 2 PM</div>
            </div>
          </div>
          <span className="font-mono text-[10px] font-semibold text-[#B6F527]">P1</span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-3 translate-x-2 group-hover:translate-x-3 transition-transform duration-300">
          <div className="flex items-center gap-3">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#1638FF] text-white">
              <Clock className="h-3.5 w-3.5" />
            </span>
            <div>
              <div className="text-xs font-medium text-white/90">Vendor Legal Redlines</div>
              <div className="text-[10px] text-white/45">Summary extracted</div>
            </div>
          </div>
          <span className="font-mono text-[10px] text-[#2EE8E8]">P2</span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-2.5 opacity-55">
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-white/30" />
            <span className="text-[11px] text-white/65">42 newsletters muted automatically</span>
          </div>
          <span className="font-mono text-[10px] text-white/35">AUTO</span>
        </div>
      </div>

      <div className="relative pt-4">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-[86%] rounded-full bg-gradient-to-r from-[#1638FF] via-[#2EE8E8] to-[#B6F527]" />
        </div>
      </div>
    </div>
  );
}

function MiniatureInsights() {
  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[22px] bg-[#1638FF] p-6 sm:p-8 text-white">
      <div
        className="pointer-events-none absolute -bottom-14 -left-10 h-56 w-56 rounded-full opacity-40 blur-3xl"
        style={{ background: "radial-gradient(circle, #2EE8E8, transparent 70%)" }}
      />
      <div className="relative flex items-start justify-between gap-4">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/70">
            Median Reply
          </div>
          <div className="mt-1 text-3xl sm:text-4xl font-semibold tracking-[-0.04em]">
            14<span className="text-lg font-normal text-white/75">m</span>
          </div>
        </div>
        <div className="rounded-full bg-[#B6F527] px-3 py-1 font-mono text-[10px] font-semibold text-[#0A0B0E]">
          −62% noise
        </div>
      </div>

      {/* Crisp SVG Spline Velocity Chart */}
      <div className="relative mt-4 flex-1 flex items-center">
        <svg viewBox="0 0 360 120" className="w-full h-24 sm:h-28 overflow-visible">
          <defs>
            <linearGradient id="insArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2EE8E8" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#2EE8E8" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0,96 C45,92 65,68 110,64 C155,60 175,32 220,38 C265,44 295,16 360,18 L360,116 L0,116 Z"
            fill="url(#insArea)"
          />
          <path
            d="M0,96 C45,92 65,68 110,64 C155,60 175,32 220,38 C265,44 295,16 360,18"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="220" cy="38" r="5" fill="#B6F527" stroke="#0A0B0E" strokeWidth="2" />
          <circle cx="360" cy="18" r="6" fill="#2EE8E8" stroke="#FFFFFF" strokeWidth="2" />
        </svg>
      </div>

      <div className="relative flex items-center justify-between gap-2 pt-3">
        {[34, 58, 42, 76, 62, 92, 68, 84, 52].map((h, i) => (
          <div
            key={i}
            className="flex-1 rounded-full bg-white/25 transition-all duration-300 group-hover:bg-white/40"
            style={{ height: `${Math.round(h * 0.28)}px` }}
          />
        ))}
      </div>
    </div>
  );
}

function MiniatureRules() {
  const nodes = [
    { label: "Inbound Thread", status: "OK", color: "bg-white border-[#0A0B0E]/12 text-[#0A0B0E]" },
    { label: "Guardrail Policy", status: "PASS", color: "bg-[#0A0B0E] border-[#0A0B0E] text-white" },
    { label: "Tone & Context", status: "SYNC", color: "bg-[#B6F527] border-[#B6F527] text-[#0A0B0E]" },
  ];

  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[22px] bg-[#FFFFFF] border border-[#0A0B0E]/8 p-6 sm:p-8 text-[#0A0B0E]">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F2F8] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-[#0A0B0E]">
          <ShieldCheck className="h-3 w-3 text-[#1638FF]" />
          Approval Gate
        </span>
        <span className="font-mono text-[10px] text-[#0A0B0E]/45">0 auto-sends</span>
      </div>

      <div className="my-auto flex flex-col gap-3 pt-3">
        {nodes.map((node, i) => (
          <div key={node.label} className="relative">
            <div
              className={`flex items-center justify-between rounded-2xl border px-4 py-3 shadow-xs transition-transform duration-300 group-hover:translate-x-1 ${node.color}`}
              style={{ transitionDelay: `${i * 40}ms` }}
            >
              <div className="flex items-center gap-2.5">
                <Check className="h-3.5 w-3.5" />
                <span className="text-xs font-semibold tracking-[-0.01em]">{node.label}</span>
              </div>
              <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] opacity-80">
                {node.status}
              </span>
            </div>
            {i < nodes.length - 1 && (
              <div className="mx-auto h-3 w-0.5 bg-[#0A0B0E]/18" />
            )}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between pt-3 text-[11px] text-[#4C4F5C]">
        <span>Deterministic checks before every draft</span>
        <span className="h-2 w-2 rounded-full bg-[#1638FF]" />
      </div>
    </div>
  );
}

function MiniatureDraftStudio() {
  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[22px] bg-[#090C11] p-6 sm:p-8 text-white">
      <div
        className="pointer-events-none absolute -right-10 -bottom-16 h-56 w-56 rounded-full opacity-45 blur-3xl"
        style={{ background: "radial-gradient(circle, #2EE8E8, #1638FF 60%, transparent 78%)" }}
      />
      <div className="relative flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {["Concise", "Executive", "Warm"].map((tone, i) => (
            <span
              key={tone}
              className={`rounded-full px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] ${
                i === 1
                  ? "bg-[#2EE8E8] text-[#050507] font-semibold"
                  : "bg-white/8 text-white/60"
              }`}
            >
              {tone}
            </span>
          ))}
        </div>
        <span className="font-mono text-[10px] text-[#B6F527]">180ms</span>
      </div>

      <div className="relative my-auto rounded-2xl border border-white/12 bg-white/[0.04] p-4 backdrop-blur-sm space-y-2.5">
        <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-white/45">
          Re: Series B Timeline
        </div>
        <p className="text-xs sm:text-[13px] leading-relaxed text-white/90">
          Thanks Elena — happy to lock the partner briefing for Tuesday. Sending the updated cohort sheet right after lunch.
        </p>
        <div className="flex items-center gap-1.5 pt-1">
          <span className="h-1.5 w-16 rounded-full bg-[#2EE8E8]/70 animate-pulse" />
          <span className="h-1.5 w-8 rounded-full bg-white/20" />
        </div>
      </div>

      <div className="relative flex items-center justify-between pt-3">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-white/50">
          Streaming Draft
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[10px] font-semibold text-[#0A0B0E]">
          Send Reply
          <ArrowUpRight className="h-3 w-3" />
        </span>
      </div>
    </div>
  );
}

const FEATURED_SYSTEMS = [
  {
    tag: "TRIAGE • REALTIME • GMAIL",
    title: "Smart Focus Engine",
    href: "/dashboard",
    miniature: <MiniatureTriage />,
  },
  {
    tag: "ANALYTICS • CHARTS • PRIVACY",
    title: "Executive Insights",
    href: "/dashboard",
    miniature: <MiniatureInsights />,
  },
  {
    tag: "RULES • GUARDRAILS • AUTO",
    title: "Autonomous Replies",
    href: "/dashboard",
    miniature: <MiniatureRules />,
  },
  {
    tag: "STREAMING • GROQ • GEMINI",
    title: "Instant Draft Studio",
    href: "/dashboard",
    miniature: <MiniatureDraftStudio />,
  },
];

export function LusionLandingExperience() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const cobaltPathRef = useRef<SVGPathElement | null>(null);
  const cobaltSheenRef = useRef<SVGPathElement | null>(null);
  const cyanPathRef = useRef<SVGPathElement | null>(null);
  const [navScrolled, setNavScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setNavScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      // Hero entrance choreography (single crisp moment on mount)
      gsap.from(".hero-stagger", {
        y: 26,
        opacity: 0,
        duration: 0.9,
        ease: "power3.out",
        stagger: 0.08,
        clearProps: "transform,opacity",
      });

      // Scroll-scrubbed Electric Cobalt -> Cyan cubic spline ribbon
      const cobaltPaths = [cobaltPathRef.current, cobaltSheenRef.current].filter(
        (p): p is SVGPathElement => p !== null
      );
      for (const path of cobaltPaths) {
        const len = path.getTotalLength();
        gsap.set(path, {
          strokeDasharray: len,
          strokeDashoffset: len * 0.92,
        });
        gsap.to(path, {
          strokeDashoffset: 0,
          ease: "none",
          scrollTrigger: {
            trigger: ".ribbon-section",
            start: "top 82%",
            end: "bottom 30%",
            scrub: 0.9,
          },
        });
      }

      // Scroll-scrubbed Electric Cyan organic curve behind statement band
      if (cyanPathRef.current) {
        const cyanLen = cyanPathRef.current.getTotalLength();
        gsap.set(cyanPathRef.current, {
          strokeDasharray: cyanLen,
          strokeDashoffset: cyanLen,
        });
        gsap.to(cyanPathRef.current, {
          strokeDashoffset: 0,
          ease: "none",
          scrollTrigger: {
            trigger: ".statement-band",
            start: "top 85%",
            end: "bottom 35%",
            scrub: 0.85,
          },
        });
      }

      // Subtle scroll reveals for sections
      gsap.utils.toArray<HTMLElement>(".reveal-block").forEach((el) => {
        gsap.from(el, {
          y: 32,
          opacity: 0,
          duration: 0.85,
          ease: "power3.out",
          clearProps: "transform,opacity",
          scrollTrigger: {
            trigger: el,
            start: "top 86%",
            once: true,
          },
        });
      });

      // Staggered Featured Systems grid reveal
      gsap.from(".system-card", {
        y: 38,
        opacity: 0,
        duration: 0.8,
        stagger: 0.1,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: ".systems-grid",
          start: "top 82%",
          once: true,
        },
      });
    }, root);

    return () => ctx.revert();
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div
      ref={rootRef}
      className="relative z-0 min-h-screen w-full bg-[#F1F2F8] text-[#0A0B0E] selection:bg-[#B6F527] selection:text-[#0A0B0E] overflow-x-clip"
    >
      {/* Sticky Floating Top Bar */}
      <header
        className={`sticky top-0 z-50 w-full transition-all duration-300 ${
          navScrolled
            ? "bg-[#F1F2F8]/82 backdrop-blur-xl border-b border-[#0A0B0E]/[0.07]"
            : "bg-transparent border-b border-transparent"
        }`}
      >
        <div className="mx-auto flex h-18 max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <Link
            href="/"
            className="group inline-flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1638FF] rounded-full"
          >
            <span className="relative flex h-6 w-6 items-center justify-center rounded-md bg-[#0A0B0E]">
              <span className="h-2 w-2 rounded-full bg-[#B6F527] transition-transform duration-300 group-hover:scale-125" />
            </span>
            <span className="font-sans text-[15px] font-semibold tracking-[0.18em] text-[#0A0B0E]">
              PRIORA
            </span>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3" aria-label="Primary">
            <Link
              href="/login"
              className="inline-flex items-center gap-2.5 rounded-full bg-[#111214] px-4 sm:px-5 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-white transition-all duration-200 hover:bg-[#1638FF] hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1638FF]"
            >
              <span>Sign In</span>
              <span className="h-1.5 w-1.5 rounded-full bg-[#B6F527]" />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-full border border-[#0A0B0E]/16 bg-white/85 px-4 sm:px-5 py-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#0A0B0E] transition-all duration-200 hover:border-[#0A0B0E] hover:bg-white hover:scale-[1.02] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1638FF]"
            >
              <span>Open App</span>
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                <span className="h-1.5 w-1.5 rounded-full bg-[#1638FF]" />
                <span className="h-1.5 w-1.5 rounded-full bg-[#2EE8E8]" />
              </span>
            </Link>
          </nav>
        </div>
      </header>

      {/* HERO: Editorial Header + Interactive WebGL 3D Stage */}
      <section className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 pt-4 sm:pt-8 pb-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-end pb-8 sm:pb-10">
          <div className="hero-stagger lg:col-span-4 space-y-3">
            <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-[#4C4F5C]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#1638FF]" />
              <span>Executive Mail OS</span>
            </div>
            <p className="max-w-[30ch] text-sm sm:text-[15px] leading-relaxed text-[#3B3E4A]">
              Priora separates urgent decisions from inbox noise, drafts grounded replies in seconds, and keeps your attention protected.
            </p>
          </div>

          <div className="hero-stagger lg:col-span-8">
            <h1 className="font-sans text-[clamp(2.5rem,5.4vw,5.2rem)] font-medium leading-[1.01] tracking-[-0.045em] text-[#0A0B0E]">
              We turn email chaos into calm executive clarity.
            </h1>
          </div>
        </div>

        {/* Full-Width Rounded Dark WebGL Stage */}
        <div className="hero-stagger relative h-[380px] sm:h-[490px] lg:h-[580px] w-full rounded-[28px] shadow-[0_30px_80px_-28px_rgba(10,11,14,0.38)]">
          <LusionHeroStage variant="hero" className="h-full w-full" />
        </div>

        <CrosshairRail label="SCROLL TO EXPLORE" />
      </section>

      {/* SCROLL-DRIVEN ELECTRIC COBALT RIBBON SECTION */}
      <section className="ribbon-section relative overflow-hidden py-20 sm:py-28 lg:py-36">
        {/* Scroll-Scrubbed Cobalt -> Cyan SVG Cubic Spline Ribbon */}
        <svg
          viewBox="0 0 1440 760"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="cobaltRibbonGrad" x1="0%" y1="10%" x2="100%" y2="85%">
              <stop offset="0%" stopColor="#1638FF" />
              <stop offset="65%" stopColor="#1F6BFF" />
              <stop offset="100%" stopColor="#2EE8E8" />
            </linearGradient>
          </defs>
          <path
            ref={cobaltPathRef}
            d="M-120,610 C180,680 260,120 620,175 C940,225 880,640 1240,565 C1400,530 1480,320 1560,210"
            fill="none"
            stroke="url(#cobaltRibbonGrad)"
            strokeWidth="128"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.92"
          />
          <path
            ref={cobaltSheenRef}
            d="M-120,610 C180,680 260,120 620,175 C940,225 880,640 1240,565 C1400,530 1480,320 1560,210"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="6"
            strokeLinecap="round"
            opacity="0.35"
          />
        </svg>

        <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="reveal-block lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/88 border border-[#0A0B0E]/10 px-3.5 py-1.5 backdrop-blur-md">
                <span className="h-1.5 w-1.5 rounded-full bg-[#1638FF]" />
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#0A0B0E]">
                  Zero Friction Triage
                </span>
              </div>

              <h2 className="font-sans text-[clamp(2.5rem,5vw,4.7rem)] font-medium leading-[1.01] tracking-[-0.045em] text-[#0A0B0E]">
                Bold Clarity, Built for Speed.
              </h2>

              <div className="rounded-2xl bg-[#F1F2F8]/82 backdrop-blur-md p-5 max-w-[46ch] border border-white/70">
                <p className="text-sm sm:text-base leading-relaxed text-[#2D303A]">
                  Every morning opens to a ranked queue of decisions that matter, backed by one-line thread briefs and context-aware drafts you can send with a keystroke.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-3 rounded-full bg-[#111214] px-6 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-white transition-all duration-200 hover:bg-[#1638FF] hover:scale-[1.02]"
                >
                  <span>Explore Workspace</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#B6F527]" />
                </Link>
                <Link
                  href="/onboarding"
                  className="inline-flex items-center gap-2 rounded-full border border-[#0A0B0E]/16 bg-white/90 px-5 py-3 font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#0A0B0E] transition-colors hover:border-[#0A0B0E]"
                >
                  <span>Launch Demo</span>
                </Link>
              </div>
            </div>

            <div className="reveal-block lg:col-span-6">
              <InboxPerspectiveMock />
            </div>
          </div>
        </div>
      </section>

      {/* 2x2 FEATURED SYSTEMS GRID */}
      <section className="mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12 py-16 sm:py-24">
        <CrosshairRail label="CORE ARCHITECTURE" />

        <div className="reveal-block flex flex-col md:flex-row md:items-end justify-between gap-6 pt-8 pb-12 sm:pb-16">
          <div className="space-y-3">
            <h2 className="font-sans text-[clamp(2.4rem,4.6vw,4.35rem)] font-medium leading-[1.02] tracking-[-0.045em] text-[#0A0B0E]">
              Featured Systems
            </h2>
            <p className="max-w-[44ch] text-sm sm:text-base text-[#4C4F5C] leading-relaxed">
              Four focused subsystems engineered together so email stops interrupting deep work.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="self-start md:self-auto inline-flex items-center gap-2 rounded-full border border-[#0A0B0E]/15 bg-white px-5 py-2.5 font-mono text-[11px] uppercase tracking-[0.16em] text-[#0A0B0E] transition-all hover:bg-[#111214] hover:text-white"
          >
            <span>Open Live View</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="systems-grid grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10">
          {FEATURED_SYSTEMS.map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="system-card group block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1638FF] rounded-[26px]"
            >
              <TiltCard
                maxTilt={4}
                className="aspect-[16/11] w-full overflow-hidden rounded-[22px] shadow-[0_24px_60px_-28px_rgba(10,11,14,0.28)]"
              >
                {item.miniature}
              </TiltCard>
              <div className="mt-4 flex flex-col gap-1.5 px-1">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#565A68]">
                  {item.tag}
                </span>
                <div className="flex items-center gap-2 font-sans text-xl sm:text-2xl font-medium tracking-[-0.03em] text-[#0A0B0E] transition-transform duration-300 group-hover:translate-x-1">
                  <ArrowRight className="h-5 w-5 text-[#1638FF] transition-transform duration-300 group-hover:translate-x-0.5" />
                  <span>{item.title}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* CYAN-RIBBON STATEMENT BAND */}
      <section className="statement-band relative overflow-hidden py-28 sm:py-36 lg:py-44">
        <svg
          viewBox="0 0 1440 460"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <path
            ref={cyanPathRef}
            d="M-80,320 C240,110 480,390 760,210 C1020,45 1220,330 1520,145"
            fill="none"
            stroke="#2EE8E8"
            strokeWidth="84"
            strokeLinecap="round"
            opacity="0.72"
          />
        </svg>

        <div className="relative z-10 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="flex items-center justify-between pb-10 text-[#0A0B0E]/45 font-mono text-xs" aria-hidden="true">
            <span>+</span>
            <span className="text-[10px] uppercase tracking-[0.24em] text-[#2F3340]">
              GMAIL SYNC • PRIVACY FIRST • ZERO CLUTTER
            </span>
            <span>+</span>
          </div>

          <h2 className="reveal-block mx-auto max-w-[16ch] text-center font-sans text-[clamp(2.8rem,6.8vw,6.4rem)] font-medium leading-[0.98] tracking-[-0.048em] text-[#0A0B0E]">
            Where Raw Noise Becomes Clear Action.
          </h2>

          <div className="flex items-center justify-between pt-10 text-[#0A0B0E]/45 font-mono text-xs" aria-hidden="true">
            <span>+</span>
            <span>+</span>
          </div>
        </div>
      </section>

      {/* OBSIDIAN CINEMA FINALE BAND */}
      <footer className="relative flex min-h-[82vh] flex-col justify-between overflow-hidden bg-[#050507] text-white">
        {/* Live Interactive WebGL Iridescent Torus-Knot + Chromatic Halo */}
        <div className="absolute inset-0">
          <LusionCinemaOrb className="h-full w-full" />
        </div>

        {/* Contrast Vignette keeping headline razor legible */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 48%, rgba(5, 5, 7, 0.25) 0%, rgba(5, 5, 7, 0.68) 72%, #050507 100%)",
          }}
          aria-hidden="true"
        />

        {/* Top Footer Crosshair Bar */}
        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12 pt-10 font-mono text-[10px] uppercase tracking-[0.24em] text-white/50">
          <span>+</span>
          <span>PRIORA MAIL OS</span>
          <span>+</span>
        </div>

        {/* Center Monumental Call To Action */}
        <div className="relative z-10 mx-auto max-w-4xl px-5 sm:px-8 py-20 text-center space-y-8">
          <h2 className="reveal-block font-sans text-[clamp(2.8rem,6.5vw,5.8rem)] font-medium leading-[1.0] tracking-[-0.048em] text-white">
            Ready for a calmer inbox?
          </h2>

          <p className="reveal-block mx-auto max-w-[42ch] text-sm sm:text-base leading-relaxed text-white/68">
            Connect Google in one click, or tour the pre-loaded workspace to feel the triage flow immediately.
          </p>

          <div className="reveal-block flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
            <Link
              href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-3 rounded-full bg-[#B6F527] px-8 py-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-[#050507] transition-all duration-200 hover:bg-white hover:scale-[1.03]"
            >
              <span>Launch Priora</span>
              <span className="h-2 w-2 rounded-full bg-[#050507]" />
            </Link>

            <Link
              href="/onboarding"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full border border-white/22 bg-white/6 px-7 py-3.5 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-white backdrop-blur-md transition-all duration-200 hover:border-white hover:bg-white/14"
            >
              <span>Explore Demo</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Bottom Editorial Footer */}
        <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10 px-5 sm:px-8 lg:px-12 py-6 font-mono text-[10px] uppercase tracking-[0.2em] text-white/50">
          <span>© 2026 Priora</span>
          <div className="flex items-center gap-6">
            <Link href="/login" className="hover:text-white transition-colors">
              Sign In
            </Link>
            <Link href="/dashboard" className="hover:text-white transition-colors">
              Workspace
            </Link>
            <Link href="/onboarding" className="hover:text-white transition-colors">
              Demo
            </Link>
          </div>
          <button
            type="button"
            onClick={scrollToTop}
            className="cursor-pointer hover:text-[#B6F527] transition-colors"
          >
            Back to top ↑
          </button>
        </div>
      </footer>
    </div>
  );
}
