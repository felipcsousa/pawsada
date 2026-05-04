// Mock NextRequest and NextResponse
jest.mock("next/server", () => ({
  NextRequest: class MockNextRequest {
    url: string;
    method: string;
    body: string;
    cookies: { getAll: () => unknown[] };

    constructor(url: string, init: { method?: string; body?: string } = {}) {
      this.url = url;
      this.method = init?.method || "GET";
      this.body = init?.body || "";
      this.cookies = { getAll: () => [] };
    }

    async text() {
      return this.body;
    }
  },
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      status: init?.status || 200,
      json: async () => body,
    }),
  },
}));

// Mock Supabase
const mockUpsert = jest.fn();
const mockExistingHotelMaybeSingle = jest.fn();
const mockExistingHotelSelect = jest.fn(() => ({
  eq: jest.fn(() => ({
    maybeSingle: mockExistingHotelMaybeSingle,
  })),
}));
const mockFrom = jest.fn(() => ({
  upsert: mockUpsert,
  select: mockExistingHotelSelect,
}));

const mockAuthGetUser = jest.fn();

jest.mock("@supabase/ssr", () => ({
  createServerClient: jest.fn(() => ({
    auth: {
      getUser: mockAuthGetUser,
    },
    from: mockFrom,
  })),
}));

jest.mock("@/integrations/supabase/client", () => ({
  supabase: {},
}));

// Mock Rate Limit
const mockCheckRateLimit = jest.fn(() => Promise.resolve({ success: true }));
jest.mock("@/lib/rateLimit", () => ({
  checkRateLimit: mockCheckRateLimit,
  getClientIp: jest.fn(() => "127.0.0.1"),
  RATE_LIMITS: { autosave: {} },
}));

import { NextRequest } from "next/server";

describe("POST /api/onboarding-autosave", () => {
  let POST: typeof import("../route").POST;

  const validUserId = "a1b2c3d4-e5f6-7890-abcd-ef1234567890";

  const validPayload = {
    ownerId: validUserId,
    step1: {
      hotelName: "Test Hotel",
      address: {
        cep: "12345-678",
        street: "Main St",
        number: "100",
        neighborhood: "Downtown",
        city: "City",
        state: "ST",
      },
      whatsapp: "11999999999",
      showWhatsappPublic: true,
      email: "test@example.com",
      showEmailPublic: true,
      checkInTime: "14:00",
      checkOutTime: "12:00",
      showHoursPublic: true,
    },
    step2: {
      acceptsDogs: true,
      acceptsCats: false,
      dogSizes: ["small", "medium"],
      notes: "Notes",
    },
    step3: {
      requiresVaccination: true,
      description: "Description",
      showDescriptionPublic: true,
      coverImageUrl: null,
    },
    slug: "test-hotel",
    originalSlug: "test-hotel",
    isPublished: false,
  };

  beforeAll(async () => {
    // Setup Env Vars
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-key";

    // Dynamically import the route so env vars are set
    const module = await import("../route");
    POST = module.POST;
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockUpsert.mockReturnValue({
      select: jest.fn(() => ({
        maybeSingle: jest.fn(() => Promise.resolve({ data: { id: "123" }, error: null })),
      })),
    });
    mockExistingHotelMaybeSingle.mockResolvedValue({ data: null, error: null });
    mockCheckRateLimit.mockResolvedValue({ success: true });
  });

  it("should return 429 if rate limit is exceeded", async () => {
    mockCheckRateLimit.mockResolvedValueOnce({ success: false });

    const req = new NextRequest("http://localhost/api/onboarding-autosave", {
      method: "POST",
      body: JSON.stringify(validPayload),
    });
    const res = await POST(req);
    expect(res.status).toBe(429);
    const json = await res.json();
    expect(json.error).toMatch(/Muitas solicitações/);
  });

  it("should return 400 if payload is missing", async () => {
    const req = new NextRequest("http://localhost/api/onboarding-autosave", {
      method: "POST",
      body: "",
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe("Payload ausente");
  });

  it("should return 400 if payload is invalid JSON", async () => {
    const req = new NextRequest("http://localhost/api/onboarding-autosave", {
      method: "POST",
      body: "{ invalid json }",
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe("Payload inválido");
  });

  it("should return 400 if validation fails (missing step1)", async () => {
    const payload = { ownerId: validUserId }; // Missing step1
    const req = new NextRequest("http://localhost/api/onboarding-autosave", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toBe("Dados inválidos");
  });

  it("should return 401 if not authenticated", async () => {
    mockAuthGetUser.mockResolvedValue({ data: { user: null } });

    const req = new NextRequest("http://localhost/api/onboarding-autosave", {
      method: "POST",
      body: JSON.stringify(validPayload),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("should return 403 if user ID does not match ownerId", async () => {
    const otherUserId = "b2c3d4e5-f6a7-8901-bcde-f12345678901";
    mockAuthGetUser.mockResolvedValue({ data: { user: { id: otherUserId } } });

    const req = new NextRequest("http://localhost/api/onboarding-autosave", {
      method: "POST",
      body: JSON.stringify(validPayload),
    });
    const res = await POST(req);
    expect(res.status).toBe(403);
  });

  it("should save draft successfully if payload is valid and user authorized", async () => {
    mockAuthGetUser.mockResolvedValue({ data: { user: { id: validUserId } } });

    const req = new NextRequest("http://localhost/api/onboarding-autosave", {
      method: "POST",
      body: JSON.stringify(validPayload),
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
  });

  it("preserves published state when beacon autosave receives a draft payload for a published hotel", async () => {
    mockAuthGetUser.mockResolvedValue({ data: { user: { id: validUserId } } });
    mockExistingHotelMaybeSingle.mockResolvedValue({
      data: { id: "hotel-123", is_published: true, accent_color: "#654321" },
      error: null,
    });

    const req = new NextRequest("http://localhost/api/onboarding-autosave", {
      method: "POST",
      body: JSON.stringify({ ...validPayload, isPublished: false }),
    });

    const res = await POST(req);

    expect(res.status).toBe(200);
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        is_published: true,
        accent_color: "#654321",
      }),
      { onConflict: "owner_id" },
    );
  });

  it("uses a provided accent color even when the existing hotel already has one", async () => {
    mockAuthGetUser.mockResolvedValue({ data: { user: { id: validUserId } } });
    mockExistingHotelMaybeSingle.mockResolvedValue({
      data: { id: "hotel-123", is_published: true, accent_color: "#654321" },
      error: null,
    });

    const req = new NextRequest("http://localhost/api/onboarding-autosave", {
      method: "POST",
      body: JSON.stringify({
        ...validPayload,
        accentColor: "#123abc",
        isPublished: false,
      }),
    });

    const res = await POST(req);

    expect(res.status).toBe(200);
    expect(mockUpsert).toHaveBeenCalledWith(
      expect.objectContaining({
        is_published: true,
        accent_color: "#123abc",
      }),
      { onConflict: "owner_id" },
    );
  });
});
