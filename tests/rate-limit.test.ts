import assert from "node:assert/strict";
import { describe, it, beforeEach } from "node:test";
import {
  RATE_LIMIT_MAX_BUCKETS,
  clientKey,
  rateLimit,
  rateLimitBucketCount,
  resetRateLimitBuckets,
} from "../src/lib/rate-limit";

function req(headers: Record<string, string>): Request {
  return new Request("https://semaklink.example/api/check", { method: "POST", headers });
}

describe("rate-limit client key", () => {
  it("uses the rightmost X-Forwarded-For hop, not a spoofed leftmost value", () => {
    assert.equal(clientKey(req({ "x-forwarded-for": "1.2.3.4, 203.0.113.9" })), "203.0.113.9");
    assert.equal(
      clientKey(req({ "x-forwarded-for": "spoof-a, spoof-b, 203.0.113.9" })),
      "203.0.113.9",
    );
    assert.equal(clientKey(req({ "x-forwarded-for": "  9.9.9.9 ,  203.0.113.9  " })), "203.0.113.9");
  });

  it("keeps the same key when only the spoofed leftmost value changes", () => {
    const a = clientKey(req({ "x-forwarded-for": "10.0.0.1, 198.51.100.7" }));
    const b = clientKey(req({ "x-forwarded-for": "10.0.0.2, 198.51.100.7" }));
    const c = clientKey(req({ "x-forwarded-for": "totally-different, 198.51.100.7" }));
    assert.equal(a, "198.51.100.7");
    assert.equal(a, b);
    assert.equal(b, c);
  });

  it("does not let spoofed proxy headers override the forwarded chain", () => {
    assert.equal(
      clientKey(
        req({
          "x-forwarded-for": "1.1.1.1, 203.0.113.20",
          "x-real-ip": "8.8.8.8",
          "cf-connecting-ip": "9.9.9.9",
        }),
      ),
      "203.0.113.20",
    );
  });

  it("falls back to single-address proxy headers, then local", () => {
    assert.equal(clientKey(req({ "x-real-ip": " 203.0.113.30 " })), "203.0.113.30");
    assert.equal(clientKey(req({ "cf-connecting-ip": "203.0.113.31" })), "203.0.113.31");
    assert.equal(clientKey(req({})), "local");
    assert.equal(clientKey(req({ "x-forwarded-for": " , " , "x-real-ip": "203.0.113.32" })), "203.0.113.32");
  });

  it("normalizes bracketed IPv6 and IPv4 with a port", () => {
    assert.equal(clientKey(req({ "x-forwarded-for": "1.1.1.1, [2001:DB8::5]:443" })), "2001:db8::5");
    assert.equal(clientKey(req({ "x-forwarded-for": "1.1.1.1, 203.0.113.40:51234" })), "203.0.113.40");
  });

  it("skips configured trusted proxy hops in multi-proxy X-Forwarded-For chains", () => {
    const headers = { "x-forwarded-for": "spoof-ip, 203.0.113.9, 10.0.0.5" };
    assert.equal(clientKey(req(headers), { trustedProxyHops: 2 }), "203.0.113.9");
    assert.equal(
      clientKey(req({ "x-forwarded-for": "other-spoof, 198.51.100.4, 10.0.0.5" }), {
        trustedProxyHops: 2,
      }),
      "198.51.100.4",
    );
    // Clamps to first entry when fewer hops exist than configured trusted proxies.
    assert.equal(
      clientKey(req({ "x-forwarded-for": "203.0.113.9" }), { trustedProxyHops: 3 }),
      "203.0.113.9",
    );
  });

  it("reads TRUSTED_PROXY_HOPS from the environment and ignores invalid values", () => {
    const prev = process.env.TRUSTED_PROXY_HOPS;
    try {
      process.env.TRUSTED_PROXY_HOPS = "2";
      assert.equal(
        clientKey(req({ "x-forwarded-for": "1.2.3.4, 203.0.113.77, 10.0.0.2" })),
        "203.0.113.77",
      );
      process.env.TRUSTED_PROXY_HOPS = "0";
      assert.equal(
        clientKey(req({ "x-forwarded-for": "1.2.3.4, 203.0.113.77" })),
        "203.0.113.77",
      );
      process.env.TRUSTED_PROXY_HOPS = "invalid";
      assert.equal(
        clientKey(req({ "x-forwarded-for": "1.2.3.4, 203.0.113.77" })),
        "203.0.113.77",
      );
    } finally {
      if (prev === undefined) delete process.env.TRUSTED_PROXY_HOPS;
      else process.env.TRUSTED_PROXY_HOPS = prev;
    }
  });

  it("still limits a client that rotates the leftmost forwarded value", () => {
    resetRateLimitBuckets();
    let blocked = 0;
    for (let i = 0; i < 15; i++) {
      const key = clientKey(req({ "x-forwarded-for": `spoof-${i}, 203.0.113.50` }));
      if (!rateLimit(key, 12, 60_000).ok) blocked += 1;
    }
    assert.equal(blocked, 3);
  });
});

describe("rate-limit bucket cleanup", () => {
  beforeEach(() => resetRateLimitBuckets());

  it("evicts expired buckets", async () => {
    for (let i = 0; i < 25; i++) rateLimit(`expired-${i}`, 12, 30);
    assert.equal(rateLimitBucketCount(), 25);
    await new Promise((resolve) => setTimeout(resolve, 60));
    rateLimit("fresh", 12, 60_000);
    assert.equal(rateLimitBucketCount(), 1);
  });

  it("caps the number of tracked buckets", () => {
    for (let i = 0; i < RATE_LIMIT_MAX_BUCKETS + 50; i++) {
      rateLimit(`rotate-${i}`, 12, 60_000);
    }
    assert.ok(
      rateLimitBucketCount() <= RATE_LIMIT_MAX_BUCKETS,
      `size ${rateLimitBucketCount()}`,
    );
  });

  it("still enforces the limit within a window", () => {
    for (let i = 0; i < 12; i++) assert.equal(rateLimit("same", 12, 60_000).ok, true);
    const blocked = rateLimit("same", 12, 60_000);
    assert.equal(blocked.ok, false);
    assert.ok(blocked.retryAfterSec >= 1);
  });
});
