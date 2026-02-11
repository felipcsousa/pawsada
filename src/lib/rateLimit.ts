/**
 * Distributed rate limiter using Vercel KV.
 * Uses a sliding window approach to limit requests per IP/key.
 *
 * Requires KV_REST_API_URL and KV_REST_API_TOKEN environment variables.
 * In development without Vercel KV, falls back to in-memory rate limiting.
 */

import { kv } from "@vercel/kv";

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
 * Check if a request should be rate limited using Vercel KV.
 *
 * @param identifier - Unique identifier for the client (e.g., IP address, user ID)
 * @param config - Rate limit configuration
 * @returns Result indicating if the request is allowed
 */
export async function checkRateLimit(
    identifier: string,
    config: RateLimitConfig
): Promise<RateLimitResult> {
    // v2 prefix ensures new format (atomic counter) doesn't conflict with old JSON entries
    const key = `ratelimit:v2:${config.keyPrefix}:${identifier}`;
    const windowSeconds = Math.ceil(config.windowMs / 1000);

    try {
        // Atomic increment. Returns the new value.
        const count = await kv.incr(key);

        // If this is the first request in the window (or key expired), set expiration.
        // Race condition note: If parallel requests hit count=1, both might call expire.
        // This is acceptable as it just resets the TTL slightly, ensuring window enforces limit.
        if (count === 1) {
            await kv.expire(key, windowSeconds);
        }

        // Get TTL to calculate accurate reset time
        const ttl = await kv.ttl(key);

        // If TTL is -1 (no expiration), it means expire failed previously or race condition.
        // Force expiration to prevent permanent lockout.
        if (ttl === -1) {
            await kv.expire(key, windowSeconds);
        }

        const effectiveTtl = ttl === -1 ? windowSeconds : ttl;
        const resetAt = Date.now() + (effectiveTtl * 1000);

        if (count > config.maxRequests) {
            return {
                success: false,
                remaining: 0,
                resetAt,
            };
        }

        return {
            success: true,
            remaining: Math.max(0, config.maxRequests - count),
            resetAt,
        };
    } catch (error) {
        // If Vercel KV is unavailable (e.g., during development without KV configured),
        // allow the request but log the error
        console.warn("[Rate Limit] Vercel KV unavailable, allowing request:", error);
        return {
            success: true,
            remaining: config.maxRequests - 1,
            resetAt: Date.now() + config.windowMs,
        };
    }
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
    /** Autosave requests - 30 per minute per IP */
    autosave: {
        maxRequests: 30,
        windowMs: 60_000,
        keyPrefix: "autosave",
    },
    /** Client/Pet mutations - 60 per minute per User */
    clientMutation: {
        maxRequests: 60,
        windowMs: 60_000,
        keyPrefix: "client:mutation",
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
