"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ShieldCheck, X } from "lucide-react";
import { authClient, useSession } from "@/lib/auth-client";

const LusionHeroStage = dynamic(
  () => import("@/components/ui/lusion-hero-stage").then((m) => m.LusionHeroStage),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full bg-[#0B0D0C]">
        <div
          className="h-full w-full opacity-70 animate-pulse"
          style={{
            background:
              "radial-gradient(circle at 30% 40%, rgba(182, 245, 39, 0.16), transparent 48%), radial-gradient(circle at 70% 62%, rgba(22, 56, 255, 0.22), transparent 52%)",
          }}
        />
      </div>
    ),
  }
);

function mapAuthError(code: string): string {
  const normalized = code.trim().toLowerCase();
  switch (normalized) {
    case "state_mismatch":
      return "Your sign-in session expired or cookies were reset. Click Continue with Google once to start a fresh sign-in.";
    case "access_denied":
      return "Google sign-in was canceled. Click Continue with Google whenever you are ready to connect.";
    case "invalid_callback_request":
    case "invalid_code":
      return "The sign-in callback could not be verified. Click Continue with Google to retry.";
    case "account_not_linked":
      return "This email is already linked with a different sign-in method. Please try again with the original account.";
    case "email_not_verified":
      return "Please verify your Google email address before signing in.";
    case "unable_to_create_user":
    case "unable_to_link_account":
      return "We could not finish creating your workspace account. Please retry in a moment.";
    default:
      if (/^[a-z0-9_-]+$/.test(normalized)) {
        return `Sign-in did not complete (${normalized.replace(/_/g, " ")}). Click Continue with Google to try again.`;
      }
      return "Sign-in did not complete. Click Continue with Google to start a fresh session.";
  }
}

export default function LoginPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const inFlightRef = useRef(false);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const glareRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (session) {
      router.push("/dashboard");
    }
  }, [session, router]);

  useEffect(() => {
    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        inFlightRef.current = false;
        setIsLoggingIn(false);
      }
    };
    window.addEventListener("pageshow", handlePageShow);

    const params = new URLSearchParams(window.location.search);
    const errorParam = params.get("error");
    let rafId = 0;
    if (errorParam) {
      rafId = requestAnimationFrame(() => {
        setAuthError(mapAuthError(errorParam));
      });
    }
    return () => {
      window.removeEventListener("pageshow", handlePageShow);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const dismissError = () => {
    setAuthError(null);
    if (typeof window !== "undefined" && window.location.search.includes("error=")) {
      const url = new URL(window.location.href);
      url.searchParams.delete("error");
      url.searchParams.delete("error_description");
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    if (!card || e.pointerType !== "mouse") return;
    const rect = card.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 7;
    const ry = (px - 0.5) * 7;
    card.style.transform = `perspective(1200px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    if (glareRef.current) {
      glareRef.current.style.opacity = "0.75";
      glareRef.current.style.background = `radial-gradient(circle at ${Math.round(px * 100)}% ${Math.round(py * 100)}%, rgba(255,255,255,0.9), transparent 58%)`;
    }
  };

  const resetTilt = () => {
    if (cardRef.current) {
      cardRef.current.style.transform = "perspective(1200px) rotateX(0deg) rotateY(0deg)";
    }
    if (glareRef.current) {
      glareRef.current.style.opacity = "0";
    }
  };

  const handleGoogleAuth = async () => {
    // Single-flight lock prevents accidental double-clicks from overwriting OAuth state cookies
    if (inFlightRef.current || isPending) return;
    inFlightRef.current = true;
    setIsLoggingIn(true);
    setAuthError(null);

    let navigating = false;
    try {
      const res = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
        disableRedirect: true,
      });

      if (res && "error" in res && res.error) {
        const rawCode =
          typeof res.error === "object" && res.error && "code" in res.error
            ? String((res.error as { code?: unknown }).code || "")
            : "";
        setAuthError(
          rawCode
            ? mapAuthError(rawCode)
            : res.error.message || "Google sign-in failed. Check database and OAuth configuration."
        );
        return;
      }

      const redirectUrl = (res as { data?: { url?: string } })?.data?.url;
      if (redirectUrl) {
        const parsed = new URL(redirectUrl);
        if (!parsed.searchParams.get("response_type")) {
          parsed.searchParams.set("response_type", "code");
        }
        navigating = true;
        window.location.assign(parsed.toString());
        return;
      }

      setAuthError("Did not receive a Google authorization URL. Please retry.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Google sign-in failed";
      console.error("Google Auth error:", err);
      setAuthError(msg);
    } finally {
      if (!navigating) {
        inFlightRef.current = false;
        setIsLoggingIn(false);
      }
    }
  };

  return (
    <div className="relative z-0 min-h-screen w-full bg-[#F1F2F8] text-[#0A0B0E] lg:grid lg:grid-cols-12">
      {/* Left Half: Live Interactive WebGL 3D Sculpture Stage (background on mobile) */}
      <div className="absolute inset-0 opacity-22 pointer-events-none lg:pointer-events-auto lg:opacity-100 lg:relative lg:col-span-7 lg:min-h-screen lg:p-4">
        <div className="relative h-full w-full overflow-hidden lg:rounded-[28px] bg-[#0B0D0C] shadow-[0_28px_70px_-30px_rgba(10,11,14,0.45)]">
          <LusionHeroStage variant="split" showHint={false} className="h-full w-full">
            {/* Editorial Caption Overlay (desktop) */}
            <div className="pointer-events-none hidden lg:flex absolute inset-0 flex-col justify-between p-10">
              <div className="flex items-center justify-between">
                <Link
                  href="/"
                  className="pointer-events-auto inline-flex items-center gap-2.5 group"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-white">
                    <span className="h-2 w-2 rounded-full bg-[#0A0B0E] transition-transform duration-300 group-hover:scale-125" />
                  </span>
                  <span className="font-sans text-sm font-semibold tracking-[0.2em] text-white">
                    PRIORA
                  </span>
                </Link>
                <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-white/55">
                  Executive Mail OS
                </span>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.24em] text-white/45">
                  <span>+</span>
                  <span>Focus • Triage • Draft</span>
                  <span>+</span>
                </div>
                <p className="max-w-[20ch] font-sans text-3xl xl:text-4xl font-medium leading-[1.06] tracking-[-0.04em] text-white">
                  Calm clarity starts the moment you sign in.
                </p>
              </div>
            </div>
          </LusionHeroStage>
        </div>
      </div>

      {/* Right Half: Crisp Studio Alabaster Auth Panel */}
      <div className="relative z-10 flex min-h-screen flex-col justify-between p-6 sm:p-10 lg:col-span-5 lg:p-12">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-[#0A0B0E]/12 bg-white/90 px-4 py-2 font-mono text-[10px] uppercase tracking-[0.18em] text-[#0A0B0E] backdrop-blur-md transition-colors hover:border-[#0A0B0E]"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>Back</span>
          </Link>
          <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#555866]">
            + AUTH
          </span>
        </div>

        <div className="my-auto py-12 flex items-center justify-center">
          <div
            ref={cardRef}
            onPointerMove={handlePointerMove}
            onPointerLeave={resetTilt}
            style={{
              transition: "transform 240ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
            className="relative w-full max-w-[400px] will-change-transform"
          >
            <div
              ref={glareRef}
              className="pointer-events-none absolute -inset-px rounded-[28px] opacity-0 transition-opacity duration-300"
              aria-hidden="true"
            />

            <div className="relative rounded-[28px] border border-[#0A0B0E]/10 bg-white/95 backdrop-blur-xl p-8 sm:p-9 shadow-[0_28px_64px_-24px_rgba(10,11,14,0.16)] space-y-6">
              <div className="space-y-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#0A0B0E]">
                  <span className="h-3 w-3 rounded-full bg-[#B6F527]" />
                </div>
                <div className="space-y-1.5">
                  <h1 className="font-sans text-2xl sm:text-[28px] font-medium tracking-[-0.035em] text-[#0A0B0E]">
                    Welcome to Priora
                  </h1>
                  <p className="text-sm leading-relaxed text-[#4C4F5C]">
                    Connect your Google account to launch your calm executive inbox workspace.
                  </p>
                </div>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="flex items-start justify-between gap-3 rounded-2xl border border-[#C93B4B]/25 bg-[#FFF1F3] px-4 py-3 text-xs leading-relaxed text-[#9F1F2E]"
                >
                  <span>{authError}</span>
                  <button
                    type="button"
                    onClick={dismissError}
                    aria-label="Dismiss error"
                    className="shrink-0 rounded-full p-0.5 text-[#9F1F2E]/70 hover:text-[#9F1F2E] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div className="space-y-3">
                <button
                  type="button"
                  onClick={handleGoogleAuth}
                  disabled={isLoggingIn || isPending}
                  className="flex w-full items-center justify-center gap-3 rounded-full bg-[#111214] px-6 py-3.5 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:bg-[#1638FF] hover:scale-[1.01] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:bg-[#111214]"
                >
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>
                    {isLoggingIn ? "Connecting securely..." : "Continue with Google"}
                  </span>
                </button>

                <Link
                  href="/onboarding"
                  className="flex w-full items-center justify-center gap-2 rounded-full border border-[#0A0B0E]/14 bg-[#F1F2F8] px-6 py-3 text-sm font-medium text-[#0A0B0E] transition-colors hover:border-[#0A0B0E] hover:bg-white"
                >
                  <span>Explore Demo Workspace</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="flex items-center justify-center gap-2 pt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#565A68]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#1638FF]" />
                <span>Encrypted OAuth via Better Auth & Neon</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-[#555866]">
          <span>PRIORA © 2026</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#B6F527]" />
            <span>Systems Operational</span>
          </span>
        </div>
      </div>
    </div>
  );
}
