"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck, Sparkles } from "lucide-react";
import { authClient, useSession } from "@/lib/auth-client";

const Liquid3DOrb = dynamic(
  () => import("@/components/ui/liquid-3d-orb").then((m) => m.Liquid3DOrb),
  { ssr: false }
);

export default function LoginPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const cardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (session) {
      router.push("/dashboard");
    }
  }, [session, router]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 10,
      ry: (px - 0.5) * 10,
      gx: Math.round(px * 100),
      gy: Math.round(py * 100),
    });
  };

  const resetTilt = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  const handleGoogleAuth = async () => {
    setIsLoggingIn(true);
    setAuthError(null);
    try {
      const res = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
        disableRedirect: true,
      });
      if (res && "error" in res && res.error) {
        setAuthError(res.error.message || "Google sign-in failed. Check database & OAuth configuration.");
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
      setAuthError("Did not receive Google authorization URL.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Google sign-in failed";
      console.error("Google Auth error:", err);
      setAuthError(msg);
    } finally {
      setIsLoggingIn(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden p-5 text-[var(--text-primary)]">
      {/* Ambient 3D Orb & Floating Pastel Spheres */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="animate-float-slow opacity-85">
          <Liquid3DOrb size={460} />
        </div>
      </div>

      {/* Back to Home Pill */}
      <div className="fixed top-5 left-5 z-20">
        <Link
          href="/"
          className="inline-flex items-center space-x-2 rounded-full glass-panel px-4 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[var(--accent-primary)] text-white text-[10px] font-semibold">
            P
          </span>
          <span>Priora</span>
        </Link>
      </div>

      {/* Interactive 3D Liquid Glass Auth Card */}
      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={resetTilt}
        style={{
          transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className="relative z-10 w-full max-w-sm animate-enter"
      >
        {/* Specular Light Glare */}
        <div
          className="pointer-events-none absolute -inset-px rounded-[28px] opacity-60"
          style={{
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.85), transparent 58%)`,
          }}
        />

        <div className="relative glass-card rounded-[28px] p-8 space-y-6">
          <div className="text-center space-y-2.5">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-primary)] text-white shadow-md">
              <Sparkles className="h-5 w-5" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight">Welcome to Priora</h1>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Sign in with Google to connect your calm AI inbox workspace.
            </p>
          </div>

          <div className="space-y-3">
            {authError && (
              <div className="rounded-2xl border border-[var(--status-urgent-border)] bg-[var(--status-urgent-subtle)] px-3.5 py-2.5 text-[11px] text-[var(--status-urgent)] text-center">
                {authError}
              </div>
            )}

            <button
              onClick={handleGoogleAuth}
              disabled={isLoggingIn || isPending}
              className="flex w-full items-center justify-center space-x-2.5 rounded-full bg-[var(--text-primary)] hover:opacity-90 text-[var(--bg-canvas)] py-3 text-xs font-semibold shadow-sm transition-all cursor-pointer disabled:opacity-60"
            >
              <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
              </svg>
              <span>{isLoggingIn ? "Connecting securely..." : "Continue with Google"}</span>
            </button>

            <Link
              href="/onboarding"
              className="flex w-full items-center justify-center space-x-1.5 rounded-full glass-panel py-2.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors"
            >
              <span>Explore Demo Workspace</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex items-center justify-center space-x-1.5 pt-1 text-[11px] text-[var(--text-muted)]">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--status-success)]" />
            <span>Encrypted OAuth via Better Auth & Neon</span>
          </div>
        </div>
      </div>
    </div>
  );
}
