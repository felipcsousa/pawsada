export interface Env {
  RATE_LIMIT_SHARED_SECRET: string;
  RATE_LIMITER: DurableObjectNamespace;
}

interface RateLimitRequest {
  identifier: string;
  config: {
    keyPrefix: string;
    maxRequests: number;
    windowMs: number;
  };
}

interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetAt: number;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { "Content-Type": "application/json" },
      });
    }

    const authHeader = request.headers.get("Authorization");
    if (
      !env.RATE_LIMIT_SHARED_SECRET ||
      authHeader !== `Bearer ${env.RATE_LIMIT_SHARED_SECRET}`
    ) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }

    let body: RateLimitRequest;
    try {
      body = await request.json() as RateLimitRequest;
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (!body.identifier || !body.config?.keyPrefix || !body.config?.maxRequests || !body.config?.windowMs) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const key = `ratelimit:v1:${body.config.keyPrefix}:${body.identifier}`;
    const id = env.RATE_LIMITER.idFromName(key);
    const obj = env.RATE_LIMITER.get(id);

    const doRequest = new Request("https://do.internal/rate-limit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const response = await obj.fetch(doRequest);
    return response;
  },
};

export class RateLimitDurableObject {
  private state: DurableObjectState;

  constructor(state: DurableObjectState) {
    this.state = state;
  }

  async fetch(request: Request): Promise<Response> {
    const body = (await request.json()) as RateLimitRequest;
    const { identifier, config } = body;
    const key = `ratelimit:v1:${config.keyPrefix}:${identifier}`;
    const windowMs = config.windowMs;
    const maxRequests = config.maxRequests;
    const now = Date.now();

    const stored = await this.state.storage.get<{
      count: number;
      expiresAt: number;
    }>(key);

    let count: number;
    let expiresAt: number;

    if (!stored || stored.expiresAt <= now) {
      count = 1;
      expiresAt = now + windowMs;
    } else {
      count = stored.count + 1;
      expiresAt = stored.expiresAt;
    }

    await this.state.storage.put(key, { count, expiresAt });

    const result: RateLimitResult = {
      success: count <= maxRequests,
      remaining: Math.max(0, maxRequests - count),
      resetAt: expiresAt,
    };

    return new Response(JSON.stringify(result), {
      headers: { "Content-Type": "application/json" },
    });
  }
}
