import {
  logReservationMessageSent,
  updateReservationDates,
  updateReservationPets,
  updateReservationWing,
  type ReservationEditingDeps,
  type ReservationEditingContext,
} from "@/domains/reservations/services/reservationEditing";

type CallName =
  | "fetchReservation"
  | "assertHotelOwner"
  | "fetchWing"
  | "wingSupportsRequest"
  | "isRangeBlocked"
  | "fetchWingReservations"
  | "assertWingAvailability"
  | "calculateStayQuote"
  | "updateReservation"
  | "fetchWingName"
  | "insertReservationEvent"
  | "ensurePetsForTutor"
  | "getPetRecordByDescriptor"
  | "replaceReservationPets";

const context: ReservationEditingContext = {
  ownerId: "owner-1",
  actor: {
    id: "owner-1",
    name: "Owner User",
    email: "owner@hotel.test",
  },
};

function makeReservation(overrides: Record<string, unknown> = {}) {
  return {
    id: "res-1",
    hotel_id: "hotel-1",
    wing_id: "wing-1",
    check_in_date: "2026-05-10",
    check_out_date: "2026-05-12",
    pet_count: 1,
    pet_details: [{ name: "Luna", species: "dog" }],
    tutor_id: "tutor-1",
    status: "confirmed",
    stay_status: "not_arrived",
    total_amount: 100,
    ...overrides,
  };
}

function makeWing(overrides: Record<string, unknown> = {}) {
  return {
    id: "wing-2",
    hotel_id: "hotel-1",
    name: "Ala Jardim",
    is_active: true,
    max_pets: 4,
    capacity_control: true,
    sharing_policy: "mixed",
    allowed_species: ["dog", "cat"],
    pricing_tiers: [],
    special_rates: [],
    blocked_periods: [],
    ...overrides,
  };
}

function makeDeps(order: CallName[], overrides: Partial<ReservationEditingDeps> = {}): ReservationEditingDeps {
  const reservation = makeReservation();
  const wing = makeWing();
  const updated = { ...reservation, wing_id: wing.id, status: "confirmed" };

  return {
    fetchReservation: jest.fn(async () => {
      order.push("fetchReservation");
      return reservation as never;
    }),
    assertHotelOwner: jest.fn(async () => {
      order.push("assertHotelOwner");
    }),
    fetchWing: jest.fn(async () => {
      order.push("fetchWing");
      return wing as never;
    }),
    wingSupportsRequest: jest.fn(() => {
      order.push("wingSupportsRequest");
      return true;
    }),
    isRangeBlocked: jest.fn(() => {
      order.push("isRangeBlocked");
      return false;
    }),
    fetchWingReservations: jest.fn(async () => {
      order.push("fetchWingReservations");
      return [{ id: "other-res", pet_count: 1 }] as never;
    }),
    assertWingAvailability: jest.fn(async () => {
      order.push("assertWingAvailability");
    }),
    calculateStayQuote: jest.fn(() => {
      order.push("calculateStayQuote");
      return { totalAmount: 150, nightlyAverage: 75 };
    }),
    updateReservation: jest.fn(async () => {
      order.push("updateReservation");
      return updated as never;
    }),
    fetchWingName: jest.fn(async () => {
      order.push("fetchWingName");
      return "Ala Antiga";
    }),
    insertReservationEvent: jest.fn(async () => {
      order.push("insertReservationEvent");
    }),
    ensurePetsForTutor: jest.fn(async () => {
      order.push("ensurePetsForTutor");
      return new Map([["luna::dog", { id: "pet-1" }]]) as never;
    }),
    getPetRecordByDescriptor: jest.fn(() => {
      order.push("getPetRecordByDescriptor");
      return { id: "pet-1" } as never;
    }),
    replaceReservationPets: jest.fn(async () => {
      order.push("replaceReservationPets");
    }),
    ...overrides,
  };
}

describe("reservationEditing service", () => {
  it("updates a reservation wing after permission, availability and price validations", async () => {
    const order: CallName[] = [];
    const deps = makeDeps(order);

    await updateReservationWing(
      {
        reservationId: "res-1",
        newWingId: "wing-2",
        recalculatePrice: true,
        note: "Preferência do tutor",
      },
      context,
      deps,
    );

    expect(order).toEqual([
      "fetchReservation",
      "assertHotelOwner",
      "fetchWing",
      "wingSupportsRequest",
      "isRangeBlocked",
      "fetchWingReservations",
      "assertWingAvailability",
      "calculateStayQuote",
      "updateReservation",
      "fetchWingName",
      "insertReservationEvent",
    ]);
    expect(deps.updateReservation).toHaveBeenCalledWith("res-1", expect.objectContaining({
      wing_id: "wing-2",
      total_amount: 150,
      nightly_rate: 75,
    }));
    expect(deps.insertReservationEvent).toHaveBeenCalledWith(expect.objectContaining({
      actorId: "owner-1",
      actorName: "Owner User",
      actorEmail: "owner@hotel.test",
      eventType: "wing_changed",
      note: "Ala alterada de Ala Antiga para Ala Jardim. Valor recalculado. Preferência do tutor",
    }));
  });

  it("updates reservation dates preserving validation, availability and event order", async () => {
    const order: CallName[] = [];
    const deps = makeDeps(order, {
      updateReservation: jest.fn(async () => {
        order.push("updateReservation");
        return makeReservation({
          check_in_date: "2026-05-11",
          check_out_date: "2026-05-13",
          status: "confirmed",
        }) as never;
      }),
    });

    await updateReservationDates(
      {
        reservationId: "res-1",
        newCheckInDate: "2026-05-11",
        newCheckOutDate: "2026-05-13",
        newCheckInWindowStart: "09:00",
        recalculatePrice: true,
        priceAdjustmentReason: "Diária alterada",
      },
      context,
      deps,
    );

    expect(order).toEqual([
      "fetchReservation",
      "assertHotelOwner",
      "fetchWing",
      "isRangeBlocked",
      "fetchWingReservations",
      "assertWingAvailability",
      "calculateStayQuote",
      "updateReservation",
      "insertReservationEvent",
    ]);
    expect(deps.updateReservation).toHaveBeenCalledWith("res-1", expect.objectContaining({
      check_in_date: "2026-05-11",
      check_out_date: "2026-05-13",
      check_in_window_start: "09:00",
      price_adjustment_reason: "Diária alterada",
    }));
    expect(deps.insertReservationEvent).toHaveBeenCalledWith(expect.objectContaining({
      eventType: "dates_changed",
      note: "Datas alteradas de 2026-05-10 – 2026-05-12 para 2026-05-11 – 2026-05-13. Valor recalculado.",
    }));
  });

  it("updates reservation pets before replacing reservation-pet links", async () => {
    const order: CallName[] = [];
    const deps = makeDeps(order, {
      fetchWing: jest.fn(async () => {
        order.push("fetchWing");
        return makeWing({ id: "wing-1" }) as never;
      }),
    });

    await updateReservationPets(
      {
        reservationId: "res-1",
        petCount: 1,
        petDetails: [{ name: "Luna", species: "dog", notes: "Mansa" }],
        absentPetCount: 0,
        note: "Cadastro revisado",
      },
      context,
      deps,
    );

    expect(order).toEqual([
      "fetchReservation",
      "assertHotelOwner",
      "fetchWing",
      "wingSupportsRequest",
      "fetchWingReservations",
      "assertWingAvailability",
      "ensurePetsForTutor",
      "getPetRecordByDescriptor",
      "updateReservation",
      "replaceReservationPets",
      "insertReservationEvent",
    ]);
    expect(deps.updateReservation).toHaveBeenCalledWith("res-1", expect.objectContaining({
      pet_count: 1,
      pet_details: [{ name: "Luna", species: "dog", notes: "Mansa", petId: "pet-1" }],
      absent_pet_count: 0,
    }));
    expect(deps.replaceReservationPets).toHaveBeenCalledWith({
      reservationId: "res-1",
      hotelId: "hotel-1",
      pets: [{ name: "Luna", species: "dog", notes: "Mansa", petId: "pet-1" }],
    });
  });

  it("logs a reservation message after fetching the reservation and checking ownership", async () => {
    const order: CallName[] = [];
    const deps = makeDeps(order);

    await logReservationMessageSent(
      {
        reservationId: "res-1",
        templateId: "owner_confirmation",
        message: "Mensagem enviada",
      },
      context,
      deps,
    );

    expect(order).toEqual([
      "fetchReservation",
      "assertHotelOwner",
      "insertReservationEvent",
    ]);
    expect(deps.insertReservationEvent).toHaveBeenCalledWith(expect.objectContaining({
      reservationId: "res-1",
      eventType: "whatsapp_message_sent",
      note: "Mensagem enviada",
      changesJson: { templateId: "owner_confirmation" },
      actorId: "owner-1",
      actorName: "Owner User",
      actorEmail: "owner@hotel.test",
    }));
  });
});
