import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/ratelimit";

function applySecurityHeaders(response: NextResponse, isHttps: boolean) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (isHttps || process.env.NODE_ENV === "production") {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains"
    );
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  const forwardedProto = request.headers.get("x-forwarded-proto");
  const isHttps =
    forwardedProto === "https" || request.nextUrl.protocol === "https:";

  const ip = getClientIp(request);
  let bucket = "api-general";
  let limit = 120;
  const windowSec = 60;

  if (pathname.startsWith("/api/ai/")) {
    bucket = "api-ai";
    limit = 30;
  } else if (pathname.startsWith("/api/auth/callback/")) {
    // Allow generous headroom for OAuth callbacks during normal sign-in while still preventing abuse
    bucket = "api-auth-callback";
    limit = 100;
  } else if (pathname.startsWith("/api/auth/")) {
    bucket = "api-auth";
    limit = 40;
  } else if (
    pathname.startsWith("/api/gmail/send") ||
    pathname.startsWith("/api/gmail/sync") ||
    pathname.startsWith("/api/gmail/schedule")
  ) {
    bucket = "api-gmail-write";
    limit = 25;
  } else if (pathname.startsWith("/api/admin/")) {
    bucket = "api-admin";
    limit = 30;
  } else if (pathname.startsWith("/api/webhooks/")) {
    bucket = "api-webhooks";
    limit = 120;
  }

  const result = await checkRateLimit(`${bucket}:${ip}`, limit, windowSec);
  const resetEpochSec = String(Math.ceil(result.resetAtMs / 1000));

  if (!result.allowed) {
    const blocked = NextResponse.json(
      {
        error: "Too Many Requests. Please slow down and try again shortly.",
        retryAfterSec: result.retryAfterSec,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(result.retryAfterSec),
          "X-RateLimit-Limit": String(result.limit),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": resetEpochSec,
        },
      }
    );
    applySecurityHeaders(blocked, isHttps);
    return blocked;
  }

  const res = NextResponse.next();
  res.headers.set("X-RateLimit-Limit", String(result.limit));
  res.headers.set("X-RateLimit-Remaining", String(result.remaining));
  res.headers.set("X-RateLimit-Reset", resetEpochSec);
  applySecurityHeaders(res, isHttps);
  return res;
}

export const config = {
  matcher: ["/api/:path*"],
};
