import { step1Schema, step2Schema } from "../onboardingSchemas";

describe("onboardingSchemas - step1Schema", () => {
  const validAddress = {
    cep: "12345-678",
    street: "Valid Street",
    number: "123",
    neighborhood: "Valid Neighborhood",
    city: "Valid City",
    state: "SP",
    complement: "Apt 1",
  };

  const validPayload = {
    hotelName: "Valid Hotel Name",
    address: validAddress,
    whatsapp: "(11) 99999-9999",
    showWhatsappPublic: true,
    email: "test@example.com",
    showEmailPublic: true,
    checkInTime: "14:00",
    checkOutTime: "12:00",
    showHoursPublic: true,
  };

  it("should validate a correct payload", () => {
    const result = step1Schema.safeParse(validPayload);
    if (!result.success) {
      console.error(result.error);
    }
    expect(result.success).toBe(true);
  });

  it("should fail when street is too long (>100)", () => {
    const payload = {
      ...validPayload,
      address: {
        ...validAddress,
        street: "a".repeat(101),
      },
    };
    const result = step1Schema.safeParse(payload);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].code).toBe("too_big");
  });

  it("should fail when number is too long (>20)", () => {
    const payload = {
      ...validPayload,
      address: {
        ...validAddress,
        number: "1".repeat(21),
      },
    };
    const result = step1Schema.safeParse(payload);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].code).toBe("too_big");
  });

  it("should fail when neighborhood is too long (>100)", () => {
    const payload = {
      ...validPayload,
      address: {
        ...validAddress,
        neighborhood: "a".repeat(101),
      },
    };
    const result = step1Schema.safeParse(payload);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].code).toBe("too_big");
  });

  it("should fail when city is too long (>100)", () => {
    const payload = {
      ...validPayload,
      address: {
        ...validAddress,
        city: "a".repeat(101),
      },
    };
    const result = step1Schema.safeParse(payload);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].code).toBe("too_big");
  });

  it("should fail when complement is too long (>255)", () => {
    const payload = {
      ...validPayload,
      address: {
        ...validAddress,
        complement: "a".repeat(256),
      },
    };
    const result = step1Schema.safeParse(payload);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].code).toBe("too_big");
  });

  it("should fail when email is too long (>255)", () => {
    const payload = {
      ...validPayload,
      email: "a".repeat(245) + "@example.com", // Total > 255
    };
    const result = step1Schema.safeParse(payload);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].code).toBe("too_big");
  });
});

describe("onboardingSchemas - step2Schema", () => {
  const validPayload = {
    acceptsDogs: true,
    acceptsCats: false,
    dogSizes: ["small", "medium"],
    notes: "Notes",
  };

  it("should validate a correct payload", () => {
    // @ts-expect-error - enum array issues in test
    const result = step2Schema.safeParse(validPayload);
    expect(result.success).toBe(true);
  });

  it("should fail when dogSizes array is too large", () => {
    const hugeArray = Array(100).fill("small");
    const payload = {
      ...validPayload,
      dogSizes: hugeArray,
    };
    // @ts-expect-error - enum array issues in test
    const result = step2Schema.safeParse(payload);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].code).toBe("too_big");
    }
  });
});
