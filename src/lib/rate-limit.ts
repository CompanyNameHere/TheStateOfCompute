/**
 * Fixed-window in-memory rate limiter.
 *
 * Deliberately process-local: this app runs as a single Node process
 * (PM2 `instances: 1`, or one container). If you ever scale to multiple
 * instances, move this to Redis — otherwise each instance gets its own
 * allowance and the effective limit multiplies.
 */

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_TRACKED_KEYS = 10_000;

function sweep(now: number): void {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
  // Pathological cardinality (spoofed XFF, say) — drop everything rather
  // than let the map grow without bound.
  if (buckets.size > MAX_TRACKED_KEYS) buckets.clear();
}

export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
};

export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();

  // Cheap amortised cleanup — no timers, so nothing keeps the process alive.
  if (buckets.size > 512) sweep(now);

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    const resetAt = now + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return { ok: true, remaining: limit - 1, resetAt, retryAfterSeconds: 0 };
  }

  existing.count += 1;
  const ok = existing.count <= limit;
  return {
    ok,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
    retryAfterSeconds: ok ? 0 : Math.ceil((existing.resetAt - now) / 1000),
  };
}

/**
 * Best-effort client IP, used only as a rate-limit bucket key.
 *
 * The app is published on 127.0.0.1:3000 and reached exclusively through the
 * Cloudflare tunnel, so the last hop is always Cloudflare.
 *
 * `cf-connecting-ip` is the only trustworthy source here: Cloudflare *sets*
 * it, overwriting anything the client sent. `x-forwarded-for` is not — CF
 * appends the real address to whatever the client supplied, so the leftmost
 * entry is attacker-controlled. Reading it first made every limit in this file
 * bypassable by rotating one header. Hence: CF header, then the *rightmost*
 * XFF entry (the one the nearest proxy added), then x-real-ip.
 */
export function clientIp(request: Request): string {
  const cf = request.headers.get("cf-connecting-ip")?.trim();
  if (cf) return cf;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded.split(",").map((hop) => hop.trim()).filter(Boolean);
    const nearest = hops[hops.length - 1];
    if (nearest) return nearest;
  }

  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

/** 429 response with the conventional headers. */
export function tooManyRequests(result: RateLimitResult): Response {
  return new Response(JSON.stringify({ error: "Too many requests" }), {
    status: 429,
    headers: {
      "content-type": "application/json",
      "retry-after": String(result.retryAfterSeconds),
      "x-ratelimit-remaining": String(result.remaining),
      "x-ratelimit-reset": String(Math.ceil(result.resetAt / 1000)),
    },
  });
}
