import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@/lib/prisma";

const googleClientId = (process.env.GOOGLE_CLIENT_ID || "").trim();
const googleClientSecret = (process.env.GOOGLE_CLIENT_SECRET || "").trim();
const isPlaceholderId = !googleClientId || googleClientId.includes("your-google-client-id");

if (isPlaceholderId) {
  console.warn(
    "\n⚠️ [Better Auth Warning]: GOOGLE_CLIENT_ID is set to a placeholder string or missing in .env.local.\n" +
    "To enable live Google OAuth sign-in, update .env.local with your real Google OAuth Client ID and Secret.\n" +
    "Required Authorized Redirect URI in Google Cloud Console:\n" +
    "  http://localhost:3000/api/auth/callback/google\n"
  );
}

const resolvedBaseURL = (
  process.env.BETTER_AUTH_URL ||
  process.env.NEXT_PUBLIC_BETTER_AUTH_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000")
).replace(/\/+$/, "");

const isHttpsBase = resolvedBaseURL.startsWith("https://");

const DEV_FALLBACK_SECRET = "priora_executive_better_auth_secret_key_2026";
const configuredSecret = (process.env.BETTER_AUTH_SECRET || "").trim();
const isProd = process.env.NODE_ENV === "production";
const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";

if (!configuredSecret || configuredSecret === DEV_FALLBACK_SECRET) {
  if (isProd && !isBuildPhase) {
    throw new Error(
      "[Better Auth] BETTER_AUTH_SECRET must be set to a unique random value in production."
    );
  }
  console.warn(
    "[Better Auth Warning]: BETTER_AUTH_SECRET is missing or using the development fallback. Set a unique random secret in production."
  );
}

const authSecret = configuredSecret || DEV_FALLBACK_SECRET;

const trustedOrigins = Array.from(
  new Set(
    [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      resolvedBaseURL,
      process.env.BETTER_AUTH_URL,
      process.env.NEXT_PUBLIC_BETTER_AUTH_URL,
      process.env.NEXT_PUBLIC_APP_URL,
      process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
    ]
      .filter((origin): origin is string => Boolean(origin && origin.trim()))
      .map((origin) => origin.trim().replace(/\/+$/, ""))
  )
);

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  account: {
    // Store encrypted, HttpOnly, CSRF-bound OAuth state in a 10-min cookie rather than
    // relying on a Neon DB roundtrip + 5-min cookie pair that causes state_mismatch on Safari/localhost.
    storeStateStrategy: "cookie",
    updateAccountOnSignIn: true,
    accountLinking: {
      enabled: true,
      trustedProviders: ["google"],
      requireLocalEmailVerified: false,
      updateUserInfoOnLink: true,
    },
  },
  socialProviders: {
    google: {
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      scope: [
        "https://www.googleapis.com/auth/gmail.readonly",
        "https://www.googleapis.com/auth/gmail.send",
        "https://www.googleapis.com/auth/gmail.modify",
        "https://www.googleapis.com/auth/gmail.compose",
      ],
      accessType: "offline",
      prompt: "consent",
      includeGrantedScopes: false,
    },
  },
  session: {
    cookieCache: {
      enabled: true,
      maxAge: 300, // 5-minute signed cookie cache to reduce Neon DB roundtrips
    },
  },
  onAPIError: {
    errorURL: "/login",
  },
  advanced: {
    useSecureCookies: isHttpsBase,
    defaultCookieAttributes: {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttpsBase,
    },
  },
  secret: authSecret,
  baseURL: resolvedBaseURL,
  trustedOrigins,
});
