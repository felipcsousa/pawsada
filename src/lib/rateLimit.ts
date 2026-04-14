export type RateLimitConfig = {
    maxRequests: number;
    windowMs: number;
    keyPrefix: string;
};

export type RateLimitResult = {
    success: boolean;
    remaining: number;
    resetAt: number;
};

function isProduction(): boolean {
    return process.env.NODE_ENV === "production";
}
function getRateLimitUrl(): string {
    return process.env.CLOUDFLARE_RATE_LIMIT_URL || "";
}
function getRateLimitSecret(): string {
    return process.env.CLOUDFLARE_RATE_LIMIT_SECRET || "";
}

export async function checkRateLimit(
    identifier: string,
    config: RateLimitConfig
): Promise<RateLimitResult> {
    const url = getRateLimitUrl();
    const secret = getRateLimitSecret();

    if (!url || !secret) {
        if (isProduction()) {
            return {
                success: false,
                remaining: 0,
                resetAt: Date.now() + config.windowMs,
            };
        }
        return {
            success: true,
            remaining: config.maxRequests - 1,
            resetAt: Date.now() + config.windowMs,
        };
    }

    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${secret}`,
            },
            body: JSON.stringify({
                identifier,
                config: {
                    keyPrefix: config.keyPrefix,
                    maxRequests: config.maxRequests,
                    windowMs: config.windowMs,
                },
            }),
        });

        if (!response.ok) {
            throw new Error(`Rate limit worker returned ${response.status}`);
        }

        return (await response.json()) as RateLimitResult;
    } catch (error) {
        console.warn("[Rate Limit] Cloudflare worker unavailable:", error);

        if (isProduction()) {
            return {
                success: false,
                remaining: 0,
                resetAt: Date.now() + config.windowMs,
            };
        }

        return {
            success: true,
            remaining: config.maxRequests - 1,
            resetAt: Date.now() + config.windowMs,
        };
    }
}

export const RATE_LIMITS = {
    publicReservation: {
        maxRequests: 10,
        windowMs: 60_000,
        keyPrefix: "reservation:public",
    },
    contactForm: {
        maxRequests: 5,
        windowMs: 60_000,
        keyPrefix: "contact:form",
    },
    autosave: {
        maxRequests: 30,
        windowMs: 60_000,
        keyPrefix: "autosave",
    },
    clientMutation: {
        maxRequests: 60,
        windowMs: 60_000,
        keyPrefix: "client:mutation",
    },
} as const satisfies Record<string, RateLimitConfig>;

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

export function getClientIp(headers: Headers): string {
    return (
        headers.get("x-real-ip") ||
        headers.get("cf-connecting-ip") ||
        headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        "unknown"
    );
}
