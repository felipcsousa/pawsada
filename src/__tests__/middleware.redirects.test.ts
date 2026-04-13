jest.mock("next/server", () => {
  class MockNextResponse {
    headers = new Map();
    cookies = { set: jest.fn() };
    redirectUrl: string | undefined;
    static next() {
      return new MockNextResponse();
    }
    static redirect(url: string | URL) {
      const r = new MockNextResponse();
      r.redirectUrl = typeof url === "string" ? url : url.toString();
      return r;
    }
  }
  class MockNextRequest {
    url: string;
    nextUrl: URL;
    headers: Map<string, string>;
    cookies: { getAll: () => never[] };
    constructor(url: string) {
      this.url = url;
      this.nextUrl = new URL(url);
      this.headers = new Map();
      this.cookies = { getAll: () => [] };
    }
  }
  return { NextResponse: MockNextResponse, NextRequest: MockNextRequest };
});

jest.mock("@/lib/appDomain", () => ({
  envAppHost: "app.pawsada.com",
  envMarketingHost: "pawsada.com",
  fallbackMarketingHostFromApp: jest.fn(),
  isAppAreaPath: jest.fn(),
  isProtectedPath: jest.fn(),
}));

jest.mock("@/integrations/supabase/middlewareClient", () => ({
  createMiddlewareClient: jest.fn(() => ({
    supabase: { auth: { getUser: jest.fn(() => Promise.resolve({ data: { user: null } })) } },
    response: { headers: new Map(), cookies: { set: jest.fn() } },
  })),
}));

import { middleware } from "../../middleware";
import { NextRequest } from "next/server";
import { isAppAreaPath, isProtectedPath } from "@/lib/appDomain";

const mockIsAppAreaPath = isAppAreaPath as jest.Mock;
const mockIsProtectedPath = isProtectedPath as jest.Mock;

describe("Middleware redirect matrix", () => {
  beforeEach(() => {
    mockIsAppAreaPath.mockReturnValue(false);
    mockIsProtectedPath.mockReturnValue(false);
  });

  it("redirects app-area path on marketing host to app host", async () => {
    mockIsAppAreaPath.mockReturnValue(true);

    const req = new NextRequest("http://pawsada.com/today");
    req.headers.set("host", "pawsada.com");

    const res = await middleware(req as any);
    expect((res as any).redirectUrl).toContain("app.pawsada.com");
  });

  it("redirects non-app path on app host to marketing host", async () => {
    mockIsAppAreaPath.mockReturnValue(false);

    const req = new NextRequest("http://app.pawsada.com/");
    req.headers.set("host", "app.pawsada.com");

    const res = await middleware(req as any);
    expect((res as any).redirectUrl).toContain("pawsada.com");
  });

  it("does not redirect app-area path on app host", async () => {
    mockIsAppAreaPath.mockReturnValue(true);

    const req = new NextRequest("http://app.pawsada.com/today");
    req.headers.set("host", "app.pawsada.com");

    const res = await middleware(req as any);
    expect((res as any).redirectUrl).toBeUndefined();
  });

  it("does not redirect non-app path on marketing host", async () => {
    mockIsAppAreaPath.mockReturnValue(false);

    const req = new NextRequest("http://pawsada.com/");
    req.headers.set("host", "pawsada.com");

    const res = await middleware(req as any);
    expect((res as any).redirectUrl).toBeUndefined();
  });

  it("redirects unauthenticated user on protected path to login", async () => {
    mockIsProtectedPath.mockReturnValue(true);
    mockIsAppAreaPath.mockReturnValue(true);

    const req = new NextRequest("http://app.pawsada.com/today");
    req.headers.set("host", "app.pawsada.com");

    const res = await middleware(req as any);
    expect((res as any).redirectUrl).toContain("/auth/login");
    expect((res as any).redirectUrl).toContain("next=%2Ftoday");
  });
});
