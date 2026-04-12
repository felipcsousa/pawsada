
// Define mocks BEFORE imports
jest.mock("next/server", () => {
  class MockNextResponse {
    headers = new Map();
    cookies = { set: jest.fn() };
    static next() { return new MockNextResponse(); }
    static redirect() { return new MockNextResponse(); }
  }
  class MockNextRequest {
    constructor(url) {
      this.url = url;
      this.nextUrl = new URL(url);
      this.headers = new Map();
      this.cookies = { getAll: () => [] };
    }
  }
  return {
    NextResponse: MockNextResponse,
    NextRequest: MockNextRequest,
  };
});

jest.mock("@/integrations/supabase/middlewareClient", () => ({
  createMiddlewareClient: jest.fn(() => ({
    supabase: { auth: { getUser: jest.fn(() => Promise.resolve({ data: { user: null } })) } },
    response: { headers: new Map(), cookies: { set: jest.fn() } },
  })),
}));

jest.mock("@/lib/appDomain", () => ({
    envAppHost: "app.local",
    envMarketingHost: "marketing.local",
    fallbackMarketingHostFromApp: jest.fn(),
    isAppAreaPath: jest.fn(() => false),
    isProtectedPath: jest.fn(() => false),
}));

// Now import the middleware
import { middleware } from "../../middleware";
import { NextRequest } from "next/server";

describe("Middleware Security Headers", () => {
  it("should add security headers to the response", async () => {
    const req = new NextRequest("http://localhost/");
    const res = await middleware(req);

    if (!res) throw new Error("res is undefined");

    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
    expect(res.headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(res.headers.get("Strict-Transport-Security")).toBe("max-age=63072000; includeSubDomains; preload");
    expect(res.headers.get("Permissions-Policy")).toBe("camera=(), microphone=(), geolocation=(), browsing-topics=()");
    expect(res.headers.get("X-Permitted-Cross-Domain-Policies")).toBe("none");

    // CSP Check
    const csp = res.headers.get("Content-Security-Policy");
    expect(csp).toBeDefined();
    expect(csp).toContain("default-src 'self'");
    // Test environment does not run with NODE_ENV="development" by default
    expect(csp).toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).not.toContain("'unsafe-eval'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
  });
});
