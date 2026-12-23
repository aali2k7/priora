export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAtMs: number;
  retryAfterSec: number;
}

const MAX_BUCKETS = 5000;
const memoryBuckets = new Map<string, number[]>();

function pruneBucketsIfNeeded() {
  if (memoryBuckets.size <= MAX_BUCKETS) return;
  const oldestKey = memoryBuckets.keys().next().value;
  if (oldestKey) memoryBuckets.delete(oldestKey);
}

/**
 * Sliding-window rate limiter.
 * Uses Upstash Redis REST pipeline when UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN are set,
 * and falls back cleanly to a bounded in-memory sliding-window log.
 */
export async function checkRateLimit(
  identifier: string,
  limit = 30,
  windowSec = 60
): Promise<RateLimitResult> {
  const now = Date.now();
  const windowMs = windowSec * 1000;
  const windowStart = now - windowMs;

  const upstashUrl = process.env.UPSTASH_REDIS_REST_URL;
  const upstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (upstashUrl && upstashToken) {
    try {
      const key = `priora:rl:${identifier}`;
      const member = `${now}-${Math.random().toString(36).slice(2, 8)}`;
      const res = await fetch(`${upstashUrl}/pipeline`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${upstashToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([
          ["ZREMRANGEBYSCORE", key, 0, windowStart],
          ["ZADD", key, now, member],
          ["ZCARD", key],
          ["EXPIRE", key, windowSec],
        ]),
        signal: AbortSignal.timeout(2500),
      });

      if (res.ok) {
        const data = (await res.json()) as Array<{ result?: number }>;
        const count = Number(data?.[2]?.result ?? 1);
        const allowed = count <= limit;
        const remaining = Math.max(0, limit - count);
        return {
          allowed,
          limit,
          remaining,
          resetAtMs: now + windowMs,
          retryAfterSec: allowed ? 0 : windowSec,
        };
      }
    } catch {
      // Fall through to memory sliding window
    }
  }

  const timestamps = (memoryBuckets.get(identifier) || []).filter(
    (ts) => ts > windowStart
  );
  const allowed = timestamps.length < limit;
  if (allowed) {
    timestamps.push(now);
  }
  if (timestamps.length === 0) {
    memoryBuckets.delete(identifier);
  } else {
    memoryBuckets.set(identifier, timestamps);
    pruneBucketsIfNeeded();
  }

  const oldest = timestamps[0] || now;
  const retryAfterSec = allowed
    ? 0
    : Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));

  return {
    allowed,
    limit,
    remaining: Math.max(0, limit - timestamps.length),
    resetAtMs: oldest + windowMs,
    retryAfterSec,
  };
}

export function getClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "127.0.0.1";
}
