import { hotelDraftSchema } from "../api";

describe("hotelDraftSchema", () => {
  const validPayload = {
    ownerId: "00000000-0000-0000-0000-000000000000",
    step1: {
      hotelName: "Valid Hotel",
      address: {
        cep: "12345678",
        street: "Valid Street",
        number: "123",
        neighborhood: "Valid Neighborhood",
        city: "Valid City",
        state: "SP",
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
      dogSizes: [],
      notes: "Some notes",
    },
    step3: {
      requiresVaccination: true,
      description: "A valid description.",
      showDescriptionPublic: true,
      coverImageUrl: "https://example.com/image.jpg",
    },
  };

  it("should validate a correct payload", () => {
    const result = hotelDraftSchema.safeParse(validPayload);
    expect(result.success).toBe(true);
  });

  it("should fail when hotelName is too long", () => {
    const payload = {
      ...validPayload,
      step1: {
        ...validPayload.step1,
        hotelName: "a".repeat(101), // Limit is 100
      },
    };
    const result = hotelDraftSchema.safeParse(payload);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].code).toBe("too_big");
    }
  });

  it("should fail when description is too long", () => {
    const payload = {
      ...validPayload,
      step3: {
        ...validPayload.step3,
        description: "a".repeat(5001), // Limit is 5000
      },
    };
    const result = hotelDraftSchema.safeParse(payload);
    expect(result.success).toBe(false);
  });

  it("should fail when coverImageUrl is not a valid URL", () => {
    const payload = {
      ...validPayload,
      step3: {
        ...validPayload.step3,
        coverImageUrl: "not-a-url",
      },
    };
    const result = hotelDraftSchema.safeParse(payload);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].code).toBe("invalid_string");
      expect(result.error.issues[0].validation).toBe("url");
    }
  });

  it("should fail when dogSizes array is too large", () => {
    const hugeArray = Array(100).fill("small");
    const payload = {
      ...validPayload,
      step2: {
        ...validPayload.step2,
        dogSizes: hugeArray,
      },
    };
    const result = hotelDraftSchema.safeParse(payload);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].code).toBe("too_big");
    }
  });

  it("should fail when coverImageUrl uses javascript: protocol (XSS attempt)", () => {
    const payload = {
      ...validPayload,
      step3: {
        ...validPayload.step3,
        coverImageUrl: "javascript:alert(1)",
      },
    };
    const result = hotelDraftSchema.safeParse(payload);
    expect(result.success).toBe(false);
  });
});
