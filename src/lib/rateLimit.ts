/**
 * Simple in-memory rate limiter for server actions.
 * Uses a sliding window approach to limit requests per IP/key.
 *
 * NOTE: In production with multiple instances, consider using Redis or Edge KV.
 * This implementation works well for single-instance deployments.
 */

type RateLimitEntry = {
    count: number;
    resetAt: number;
};

const rateLimitStore = new Map<string, RateLimitEntry>();

// Cleanup old entries periodically to prevent memory leaks
const CLEANUP_INTERVAL_MS = 60_000; // 1 minute
let lastCleanup = Date.now();

function cleanupExpiredEntries() {
    const now = Date.now();
    if (now - lastCleanup < CLEANUP_INTERVAL_MS) return;

    lastCleanup = now;
    const entries = Array.from(rateLimitStore.entries());
    for (const [key, entry] of entries) {
        if (entry.resetAt <= now) {
            rateLimitStore.delete(key);
        }
    }
}

export type RateLimitConfig = {
    /** Maximum number of requests allowed in the window */
    maxRequests: number;
    /** Time window in milliseconds */
    windowMs: number;
    /** Prefix for the key (e.g., action name) */
    keyPrefix: string;
};

export type RateLimitResult = {
    success: boolean;
    remaining: number;
    resetAt: number;
};

/**
 * Check if a request should be rate limited.
 *
 * @param identifier - Unique identifier for the client (e.g., IP address, user ID)
 * @param config - Rate limit configuration
 * @returns Result indicating if the request is allowed
 */
export function checkRateLimit(
    identifier: string,
    config: RateLimitConfig
): RateLimitResult {
    cleanupExpiredEntries();

    const now = Date.now();
    const key = `${config.keyPrefix}:${identifier}`;
    const entry = rateLimitStore.get(key);

    // No existing entry or window expired - allow and start new window
    if (!entry || entry.resetAt <= now) {
        const newEntry: RateLimitEntry = {
            count: 1,
            resetAt: now + config.windowMs,
        };
        rateLimitStore.set(key, newEntry);
        return {
            success: true,
            remaining: config.maxRequests - 1,
            resetAt: newEntry.resetAt,
        };
    }

    // Window still active
    if (entry.count >= config.maxRequests) {
        return {
            success: false,
            remaining: 0,
            resetAt: entry.resetAt,
        };
    }

    // Increment count
    entry.count += 1;
    return {
        success: true,
        remaining: config.maxRequests - entry.count,
        resetAt: entry.resetAt,
    };
}

/**
 * Rate limit configurations for different actions
 */
export const RATE_LIMITS = {
    /** Public reservation requests - 10 per minute per IP */
    publicReservation: {
        maxRequests: 10,
        windowMs: 60_000,
        keyPrefix: "reservation:public",
    },
    /** Contact form submissions - 5 per minute per IP */
    contactForm: {
        maxRequests: 5,
        windowMs: 60_000,
        keyPrefix: "contact:form",
    },
} as const satisfies Record<string, RateLimitConfig>;

/**
 * Error thrown when rate limit is exceeded.
 * Contains metadata for proper error handling.
 */
export class RateLimitError extends Error {
    readonly remaining: number;
    readonly resetAt: number;
    readonly retryAfterMs: number;

    constructor(result: RateLimitResult) {
        const retryAfterMs = Math.max(0, result.resetAt - Date.now());
        const retryAfterSec = Math.ceil(retryAfterMs / 1000);
        super(
            `Muitas solicitações. Tente novamente em ${retryAfterSec} segundo${retryAfterSec !== 1 ? "s" : ""}.`
        );
        this.name = "RateLimitError";
        this.remaining = result.remaining;
        this.resetAt = result.resetAt;
        this.retryAfterMs = retryAfterMs;
    }
}

/**
 * Helper to extract IP from headers.
 * Works with most deployment platforms (Vercel, Cloudflare, etc.)
 */
export function getClientIp(headers: Headers): string {
    return (
        headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        headers.get("x-real-ip") ||
        headers.get("cf-connecting-ip") ||
        "unknown"
    );
}
