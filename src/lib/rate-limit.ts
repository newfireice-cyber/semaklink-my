type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

/** Upper bound on tracked client keys, so rotating keys cannot grow memory without limit. */
export const RATE_LIMIT_MAX_BUCKETS = 10_000;

function pruneExpired(now: number): void {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

function evictOldestUntilBelowCap(): void {
  // Map iteration order is insertion order; refreshed buckets are re-inserted,
  // so the first key is the least recently started window.
  while (buckets.size >= RATE_LIMIT_MAX_BUCKETS) {
    const oldest = buckets.keys().next().value;
    if (oldest === undefined) break;
    buckets.delete(oldest);
  }
}

export function rateLimit(
  key: string,
  limit = 12,
  windowMs = 60_000,
): { ok: boolean; retryAfterSec: number } {
  const now = Date.now();
  pruneExpired(now);
  const current = buckets.get(key);
  if (!current) {
    evictOldestUntilBelowCap();
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterSec: 0 };
  }
  if (current.count >= limit) {
    return {
      ok: false,
      retryAfterSec: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }
  current.count += 1;
  return { ok: true, retryAfterSec: 0 };
}

/** Number of client keys currently tracked. Exported for tests and diagnostics. */
export function rateLimitBucketCount(): number {
  return buckets.size;
}

/** Clears all tracked buckets. Exported for tests. */
export function resetRateLimitBuckets(): void {
  buckets.clear();
}

function cleanAddress(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let value = raw.trim().replace(/^"|"$/g, "").trim();
  if (!value) return null;
  if (value.startsWith("[")) {
    const end = value.indexOf("]");
    if (end !== -1) value = value.slice(1, end);
  } else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(value)) {
    value = value.slice(0, value.lastIndexOf(":"));
  }
  value = value.trim().toLowerCase();
  return value || null;
}

/**
 * Derives the rate-limit key for a request.
 *
 * The leftmost X-Forwarded-For entry is supplied by the caller and can be
 * changed on every request, so it is never used. When a reverse proxy appends
 * the address it observed, that address is the rightmost entry. Single-address
 * proxy headers (X-Real-IP, CF-Connecting-IP) are used only when no
 * X-Forwarded-For chain is present.
 */
export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded
      .split(",")
      .map((part) => cleanAddress(part))
      .filter((part): part is string => part !== null);
    const nearest = hops.at(-1);
    if (nearest) return nearest;
  }
  const realIp = cleanAddress(request.headers.get("x-real-ip"));
  if (realIp) return realIp;
  const cfIp = cleanAddress(request.headers.get("cf-connecting-ip"));
  if (cfIp) return cfIp;
  return "local";
}
