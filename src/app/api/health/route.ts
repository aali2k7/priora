import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const startedAt = Date.now();
  let dbHealthy = false;
  let dbError: string | null = null;

  try {
    await prisma.$queryRaw`SELECT 1`;
    dbHealthy = true;
  } catch (err) {
    console.error("[GET /api/health] Database health check failed:", err);
    dbError = "Database connection unavailable";
  }

  const envStatus = {
    database: Boolean(process.env.DATABASE_URL),
    googleOAuth: Boolean(
      process.env.GOOGLE_CLIENT_ID &&
        !process.env.GOOGLE_CLIENT_ID.includes("your-google-client-id") &&
        process.env.GOOGLE_CLIENT_SECRET
    ),
    betterAuthSecret: Boolean(process.env.BETTER_AUTH_SECRET),
    groqAi: Boolean(process.env.GROQ_API_KEY),
    geminiAi: Boolean(process.env.GEMINI_API_KEY),
    gmailPubSub: Boolean(process.env.GMAIL_PUBSUB_TOPIC_NAME),
  };

  const status = dbHealthy ? 200 : 503;

  return NextResponse.json(
    {
      ok: dbHealthy,
      latencyMs: Date.now() - startedAt,
      timestamp: new Date().toISOString(),
      database: { connected: dbHealthy, error: dbError },
      services: envStatus,
    },
    { status }
  );
}
