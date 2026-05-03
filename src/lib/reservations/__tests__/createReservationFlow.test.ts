import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { WingWithRelations } from "@/domains/wings";
import type { ReservationCreationPayload } from "@/domains/reservations/services/createReservationFlow";
import { processReservationCreation } from "@/domains/reservations/services/createReservationFlow";

const mockWing: WingWithRelations = {
  id: "wing-1",
  hotel_id: "hotel-1",
  name: "Ala Principal",
  description: null,
  allowed_species: ["dog"],
  max_pets: 4,
  sharing_policy: "mixed",
  pricing_strategy: "per_pet",
  base_daily_rate: 100,
  price_per_pet: 80,
  additional_pet_rate: null,
  max_pets_per_reservation: null,
  allow_mixed_tutors: true,
  notes: null,
  is_active: true,
  created_at: "2024-01-01T00:00:00.000Z",
  updated_at: "2024-01-01T00:00:00.000Z",
  special_rates: [],
  pricing_tiers: [],
  blocked_periods: [],
};

const basePayload: ReservationCreationPayload = {
  hotel: { id: "hotel-1", reservation_hold_hours: 24 },
  checkInDate: "2024-06-10",
  checkOutDate: "2024-06-12",
  petCount: 2,
  tutorName: "Ana",
  tutorWhatsapp: "5511999999999",
  tutorEmail: "ana@example.com",
  notes: "Cuidados especiais",
  assignments: [
    {
      wingId: "wing-1",
      petCount: 2,
      petDetails: [
        { name: "Rex", species: "dog" },
        { name: "Luna", species: "dog" },
      ],
    },
  ],
  source: "public_form",
};

const mockClient = {} as SupabaseClient<Database>;

function buildDeps() {
  const pets = [
    { id: "pet-1", name: "Rex", species: "dog" },
    { id: "pet-2", name: "Luna", species: "dog" },
    { id: "pet-3", name: "Bolt", species: "dog" },
  ];

  return {
    loadWings: jest.fn().mockResolvedValue([mockWing]),
    findOrCreateTutor: jest.fn().mockResolvedValue({ id: "tutor-1" }),
    ensurePetsForTutor: jest.fn().mockResolvedValue(pets),
    getPetRecordByDescriptor: jest.fn((records, descriptor) =>
      records.find((record: { name?: string | null; species?: string | null }) => {
        return record.name === descriptor.name && record.species === descriptor.species;
      }),
    ),
    fetchWingReservations: jest.fn().mockResolvedValue([]),
    assertWingAvailability: jest.fn().mockResolvedValue(undefined),
    isRangeBlocked: jest.fn().mockReturnValue(false),
    calculateStayQuote: jest.fn().mockReturnValue({
      totalAmount: 200,
      totalNights: 2,
      nightlyAverage: 100,
      breakdown: [],
    }),
    createReservation: jest.fn().mockResolvedValue({
      id: "res-1",
      status: "pending_owner_confirmation",
    }),
    linkPetsToReservation: jest.fn().mockResolvedValue(undefined),
    deleteReservations: jest.fn().mockResolvedValue(undefined),
  };
}

describe("processReservationCreation", () => {
  it("creates reservations with linked pets", async () => {
    const deps = buildDeps();

    const result = await processReservationCreation({
      payload: basePayload,
      serviceClient: mockClient,
      serverClient: mockClient,
      deps,
    });

    expect(result).toEqual({
      success: true,
      reservationIds: ["res-1"],
      allocationGroupId: null,
    });
    expect(deps.loadWings).toHaveBeenCalledWith("hotel-1", ["wing-1"], mockClient);
    expect(deps.createReservation).toHaveBeenCalledTimes(1);
    expect(deps.linkPetsToReservation).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ petId: "pet-1" }),
        expect.objectContaining({ petId: "pet-2" }),
      ]),
      mockClient,
    );
  });

  it("rolls back created reservations if a later assignment fails", async () => {
    const deps = buildDeps();
  const payload: ReservationCreationPayload = {
    ...basePayload,
    petCount: 3,
    assignments: [
      ...basePayload.assignments,
      {
          wingId: "wing-1",
          petCount: 1,
          petDetails: [{ name: "Bolt", species: "dog" }],
        },
      ],
    };

    deps.createReservation
      .mockResolvedValueOnce({
        id: "res-1",
        status: "pending_owner_confirmation",
      })
      .mockRejectedValueOnce(new Error("Erro ao salvar"));

    await expect(
      processReservationCreation({
        payload,
        serviceClient: mockClient,
        serverClient: mockClient,
        deps,
      }),
    ).rejects.toThrow("Erro ao salvar");

    expect(deps.deleteReservations).toHaveBeenCalledWith(["res-1"], mockClient);
  });
});
