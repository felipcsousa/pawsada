import { step3Schema } from "../onboardingSchemas";

describe("step3Schema Vulnerability Reproduction", () => {
  const validPayload = {
    requiresVaccination: true,
    description: "A valid description with enough characters (at least 40). This is definitely long enough.",
    showDescriptionPublic: true,
    coverImageUrl: "https://example.com/image.jpg",
    coverImage: undefined // optional
  };

  it("should accept a valid https URL", () => {
    const result = step3Schema.safeParse(validPayload);
    expect(result.success).toBe(true);
  });

  it("should reject a javascript: URL (XSS Protection)", () => {
    const payload = {
      ...validPayload,
      coverImageUrl: "javascript:alert(1)",
    };
    const result = step3Schema.safeParse(payload);
    expect(result.success).toBe(false);
  });

  it("should reject a URL that is too long", () => {
    const payload = {
      ...validPayload,
      coverImageUrl: "https://example.com/" + "a".repeat(2050),
    };
    const result = step3Schema.safeParse(payload);
    expect(result.success).toBe(false);
  });
});
