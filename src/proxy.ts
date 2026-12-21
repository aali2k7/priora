import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/ratelimit";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  const ip = getClientIp(request);
  let bucket = "api-general";
  let limit = 120;
  const windowSec = 60;

  if (pathname.startsWith("/api/ai/")) {
    bucket = "api-ai";
    limit = 30;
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
  }

  const result = await checkRateLimit(`${bucket}:${ip}`, limit, windowSec);

  if (!result.allowed) {
    return NextResponse.json(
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
        },
      }
    );
  }

  const res = NextResponse.next();
  res.headers.set("X-RateLimit-Limit", String(result.limit));
  res.headers.set("X-RateLimit-Remaining", String(result.remaining));
  return res;
}

export const config = {
  matcher: ["/api/:path*"],
};
