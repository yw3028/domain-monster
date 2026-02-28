import type { RequestHandler } from "express";

type SlidingWindowEntry = { timestamps: number[] };

export type RateLimitOptions = {
  windowMs: number;
  maxRequests: number;
  /** Key extractor — defaults to IP address */
  keyFn?: (req: Parameters<RequestHandler>[0]) => string;
  /** How often to purge stale entries (ms). Defaults to 60 s. */
  cleanupIntervalMs?: number;
};

export function rateLimit({
  windowMs,
  maxRequests,
  keyFn,
  cleanupIntervalMs = 60_000,
}: RateLimitOptions): RequestHandler {
  const store = new Map<string, SlidingWindowEntry>();

  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store) {
      entry.timestamps = entry.timestamps.filter((t) => now - t < windowMs);
      if (entry.timestamps.length === 0) store.delete(key);
    }
  }, cleanupIntervalMs);
  cleanup.unref();

  return (req, res, next) => {
    const key =
      keyFn?.(req) ??
      (req.ip || req.socket.remoteAddress || "unknown");
    const now = Date.now();

    let entry = store.get(key);
    if (!entry) {
      entry = { timestamps: [] };
      store.set(key, entry);
    }

    entry.timestamps = entry.timestamps.filter((t) => now - t < windowMs);

    if (entry.timestamps.length >= maxRequests) {
      const oldestInWindow = entry.timestamps[0]!;
      const retryAfterSec = Math.ceil((oldestInWindow + windowMs - now) / 1000);

      res.set("Retry-After", String(retryAfterSec));
      res.set("X-RateLimit-Limit", String(maxRequests));
      res.set("X-RateLimit-Remaining", "0");
      res.set("X-RateLimit-Reset", String(Math.ceil((oldestInWindow + windowMs) / 1000)));

      return res.status(429).json({
        error: "rate_limit_exceeded",
        message: `Too many requests. Try again in ${retryAfterSec}s.`,
        retryAfterSeconds: retryAfterSec,
      });
    }

    entry.timestamps.push(now);

    res.set("X-RateLimit-Limit", String(maxRequests));
    res.set("X-RateLimit-Remaining", String(maxRequests - entry.timestamps.length));

    next();
  };
}
