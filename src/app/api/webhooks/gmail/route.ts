import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { syncGmailHistoryDelta } from "@/server/services/gmail-sync";
import { safeEmailSchema } from "@/lib/validators";

interface PubSubMessagePayload {
  message?: {
    data?: string;
    messageId?: string;
    publishTime?: string;
  };
  subscription?: string;
}

interface DecodedPushData {
  emailAddress?: string;
  historyId?: string | number;
}

function timingSafeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyWebhookSecret(req: Request, expectedSecret: string): boolean {
  const authHeader = req.headers.get("authorization") || "";
  if (authHeader.startsWith("Bearer ")) {
    const bearerToken = authHeader.slice(7).trim();
    if (bearerToken && timingSafeEquals(bearerToken, expectedSecret)) {
      return true;
    }
  }
  const url = new URL(req.url);
  const queryToken = url.searchParams.get("token") || "";
  if (queryToken && timingSafeEquals(queryToken, expectedSecret)) {
    return true;
  }
  return false;
}

/**
 * Webhook endpoint for Google Cloud Pub/Sub Gmail Push Notifications.
 * Google Pub/Sub POSTs notifications here in real-time when new emails arrive.
 */
export async function POST(req: Request) {
  try {
    const webhookSecret = (process.env.GMAIL_WEBHOOK_SECRET || "").trim();
    if (webhookSecret) {
      if (!verifyWebhookSecret(req, webhookSecret)) {
        return NextResponse.json(
          { status: "error", message: "Unauthorized webhook request" },
          { status: 401 }
        );
      }
    } else if (process.env.NODE_ENV === "production") {
      console.error("[Gmail Webhook] GMAIL_WEBHOOK_SECRET is not configured in production.");
      return NextResponse.json(
        { status: "error", message: "Webhook endpoint not configured" },
        { status: 503 }
      );
    }

    const body: PubSubMessagePayload = await req.json().catch(() => ({}));

    if (!body?.message?.data || typeof body.message.data !== "string") {
      console.warn("[Gmail Webhook] Received Pub/Sub POST without message data.");
      return NextResponse.json({ status: "ignored", message: "No message data" }, { status: 200 });
    }

    // 1. Decode base64 encoded Pub/Sub payload
    let pushData: DecodedPushData = {};
    try {
      const decodedRaw = Buffer.from(body.message.data, "base64").toString("utf-8");
      pushData = JSON.parse(decodedRaw) as DecodedPushData;
    } catch (parseErr) {
      console.error("[Gmail Webhook] Failed to decode Pub/Sub base64 data:", parseErr);
      return NextResponse.json({ status: "error", message: "Invalid payload format" }, { status: 200 });
    }

    const { emailAddress, historyId } = pushData;
    const emailCheck = safeEmailSchema.safeParse(emailAddress || "");
    if (!emailCheck.success) {
      return NextResponse.json({ status: "ignored", message: "Invalid email address" }, { status: 200 });
    }

    const normalizedEmail = emailCheck.data.toLowerCase();
    const safeHistoryId =
      historyId !== undefined && /^\d+$/.test(String(historyId))
        ? String(historyId)
        : undefined;

    console.log(
      `[Gmail Webhook] Push notification received for ${normalizedEmail} (historyId: ${safeHistoryId ?? "none"})`
    );

    // 2. Lookup connected account in PostgreSQL
    const account = await prisma.gmailAccount.findFirst({
      where: { email: { equals: normalizedEmail, mode: "insensitive" } },
    });

    if (!account) {
      console.warn(`[Gmail Webhook] Received push for unregistered email: ${normalizedEmail}`);
      return NextResponse.json({ status: "ignored", message: "Account not found" }, { status: 200 });
    }

    // 3. Process incremental delta sync non-blockingly
    syncGmailHistoryDelta(account.userId, safeHistoryId).catch((err) => {
      console.error(`[Gmail Webhook] Delta sync error for ${normalizedEmail}:`, err);
    });

    // Always acknowledge Pub/Sub message with 200 OK immediately
    return NextResponse.json({ status: "ok", received: true }, { status: 200 });
  } catch (error) {
    console.error("[Gmail Webhook] Error processing Pub/Sub push:", error);
    return NextResponse.json(
      { status: "error", message: "Failed to process webhook" },
      { status: 200 }
    );
  }
}
