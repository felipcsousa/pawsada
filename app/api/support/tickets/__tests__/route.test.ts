jest.mock("next/server", () => ({
  NextRequest: class MockNextRequest {
    url: string;
    method: string;
    body: string;
    headers: { get: (key: string) => string | null };

    constructor(
      url: string,
      init: { method?: string; body?: string; headers?: Record<string, string> } = {},
    ) {
      this.url = url;
      this.method = init?.method || "GET";
      this.body = init?.body || "";
      this.headers = { get: (key: string) => init?.headers?.[key] || null };
    }

    async json() {
      if (!this.body) throw new Error("Body is empty");
      return JSON.parse(this.body);
    }
  },
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status || 200,
      json: async () => body,
    }),
  },
}));

const mockCheckRateLimit = jest.fn(() => Promise.resolve({ success: true }));
jest.mock("@/lib/rateLimit", () => ({
  checkRateLimit: mockCheckRateLimit,
  getClientIp: jest.fn(() => "127.0.0.1"),
  RATE_LIMITS: { contactForm: {} },
}));

const mockGetUser = jest.fn(() =>
  Promise.resolve({ data: { user: { id: "user-123" } } }),
);
jest.mock("@/integrations/supabase/serverClient", () => ({
  createSupabaseServerClient: jest.fn(() =>
    Promise.resolve({
      auth: { getUser: mockGetUser },
    }),
  ),
}));

const mockFetch = jest.fn();
global.fetch = mockFetch;

import { NextRequest } from "next/server";

describe("POST /api/support/tickets", () => {
  let POST: typeof import("../route").POST;

  const validPayload = {
    name: "John Doe",
    email: "john@example.com",
    description: "I need help with my account.",
  };

  beforeAll(async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "test-key";
    process.env.EDGE_INTERNAL_FUNCTION_SECRET = "edge-secret";

    const module = await import("../route");
    POST = module.POST;
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockCheckRateLimit.mockResolvedValue({ success: true });
    mockGetUser.mockResolvedValue({ data: { user: { id: "user-123" } } });
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    });
  });

  it("should return 429 if rate limit is exceeded", async () => {
    mockCheckRateLimit.mockResolvedValueOnce({ success: false });

    const req = new NextRequest("http://localhost/api/support/tickets", {
      method: "POST",
      body: JSON.stringify(validPayload),
    });
    const res = await POST(req);
    expect(res.status).toBe(429);
    const json = await res.json();
    expect(json.error).toMatch(/Muitas solicitações/);
  });

  it("should return 400 if payload is invalid JSON", async () => {
    const req = new NextRequest("http://localhost/api/support/tickets", {
      method: "POST",
      body: "{ invalid json }",
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe("Payload inválido");
  });

  it("should return 400 if validation fails (missing email)", async () => {
    const payload = { ...validPayload, email: "" };
    const req = new NextRequest("http://localhost/api/support/tickets", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe("Email inválido");
  });

  it("should return 400 if description too long", async () => {
    const payload = { ...validPayload, description: "a".repeat(2001) };
    const req = new NextRequest("http://localhost/api/support/tickets", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe("Descrição muito longa");
  });

  it("should ignore userId from client payload and use server-derived value", async () => {
    const payload = {
      ...validPayload,
      userId: "spoofed-client-id",
    };
    const req = new NextRequest("http://localhost/api/support/tickets", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);

    const callBody = JSON.parse(mockFetch.mock.calls[0][1].body);
    expect(callBody.userId).toBe("user-123");
    expect(callBody.userId).not.toBe("spoofed-client-id");
  });

  it("should derive userId from server session and send to edge", async () => {
    const req = new NextRequest("http://localhost/api/support/tickets", {
      method: "POST",
      body: JSON.stringify(validPayload),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/functions/v1/support-tickets"),
      expect.objectContaining({
        body: expect.not.stringContaining("spoofed-client-id"),
      }),
    );

    const callBody = JSON.parse(
      mockFetch.mock.calls[0][1].body,
    );
    expect(callBody.userId).toBe("user-123");
  });

  it("should send edge internal secret header", async () => {
    const req = new NextRequest("http://localhost/api/support/tickets", {
      method: "POST",
      body: JSON.stringify(validPayload),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("/functions/v1/support-tickets"),
      expect.objectContaining({
        headers: expect.objectContaining({
          "x-edge-internal-secret": "edge-secret",
        }),
      }),
    );
  });

  it("should not send Authorization header to edge function", async () => {
    const req = new NextRequest("http://localhost/api/support/tickets", {
      method: "POST",
      body: JSON.stringify(validPayload),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);

    const callHeaders = mockFetch.mock.calls[0][1].headers;
    expect(callHeaders).not.toHaveProperty("Authorization");
    expect(callHeaders).not.toContainEqual(
      expect.stringContaining("Bearer"),
    );
  });

  it("should return 500 if edge function fails", async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      text: async () => "Edge Function Error",
    });

    const req = new NextRequest("http://localhost/api/support/tickets", {
      method: "POST",
      body: JSON.stringify(validPayload),
    });
    const res = await POST(req);
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toBe("Erro ao processar ticket");
  });
});
