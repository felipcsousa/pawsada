import { randomUUID } from "crypto";
import { addHours } from "date-fns";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/integrations/supabase/types";
import type { ReservationPetDetail } from "@/domains/reservations/repositories/reservations";
import type { WingWithRelations } from "@/domains/wings";
import {
  assertWingAvailability,
  fetchWingReservations,
  isRangeBlocked,
} from "@/domains/reservations/services/reservationValidation";
import { wingSupportsRequest } from "@/domains/reservations/services/capacityEngine";
import { findOrCreateTutor } from "@/domains/clients/repositories/tutors";
import { ensurePetsForTutor, getPetRecordByDescriptor } from "@/domains/clients/repositories/pets";
import { calculateStayQuote, type StayQuote } from "@/domains/reservations/services/capacityEngine";
import { createReservation } from "@/domains/reservations/repositories/reservations";
import { linkPetsToReservation } from "@/domains/reservations/repositories/reservationPets";

type MinimalHotel = Pick<Tables<"hotels">, "id" | "reservation_hold_hours">;

export type ReservationAssignmentInput = {
  wingId: string;
  petCount: number;
  petDetails: ReservationPetDetail[];
  notes?: string | null;
};

export type ReservationCreationPayload = {
  hotel: MinimalHotel;
  checkInDate: string;
  checkOutDate: string;
  petCount: number;
  tutorName: string;
  tutorWhatsapp: string;
  tutorEmail?: string | null;
  notes?: string | null;
  assignments: ReservationAssignmentInput[];
  allocationGroupId?: string | null;
  source: Database["public"]["Enums"]["reservation_source"];
};

type ReservationCreationDeps = {
  loadWings: (hotelId: string, wingIds: string[], client: SupabaseClient<Database>) => Promise<WingWithRelations[]>;
  findOrCreateTutor: typeof findOrCreateTutor;
  ensurePetsForTutor: typeof ensurePetsForTutor;
  getPetRecordByDescriptor: typeof getPetRecordByDescriptor;
  fetchWingReservations: typeof fetchWingReservations;
  assertWingAvailability: typeof assertWingAvailability;
  isRangeBlocked: typeof isRangeBlocked;
  calculateStayQuote: typeof calculateStayQuote;
  createReservation: typeof createReservation;
  linkPetsToReservation: typeof linkPetsToReservation;
  deleteReservations: (reservationIds: string[], client: SupabaseClient<Database>) => Promise<void>;
};

const defaultDeps: ReservationCreationDeps = {
  async loadWings(hotelId, wingIds, client) {
    if (!wingIds.length) return [];
    const { data, error } = await client
      .from("hotel_wings")
      .select(
        "*, special_rates:hotel_wing_special_rates(*), pricing_tiers:hotel_wing_pricing_tiers(*), blocked_periods:hotel_wing_blocked_periods(*)",
      )
      .eq("hotel_id", hotelId)
      .eq("is_active", true)
      .in("id", wingIds);

    if (error) {
      throw error;
    }

    return (data ?? []) as WingWithRelations[];
  },
  findOrCreateTutor,
  ensurePetsForTutor,
  getPetRecordByDescriptor,
  fetchWingReservations,
  assertWingAvailability,
  isRangeBlocked,
  calculateStayQuote,
  createReservation,
  linkPetsToReservation,
  async deleteReservations(reservationIds, client) {
    if (!reservationIds.length) return;
    await client.from("hotel_reservations").delete().in("id", reservationIds);
  },
};

export type ReservationCreationResult = {
  success: true;
  reservationIds: string[];
  allocationGroupId: string | null;
};

export async function processReservationCreation({
  payload,
  serviceClient,
  serverClient,
  deps = defaultDeps,
}: {
  payload: ReservationCreationPayload;
  serviceClient: SupabaseClient<Database>;
  serverClient: SupabaseClient<Database>;
  deps?: ReservationCreationDeps;
}): Promise<ReservationCreationResult> {
  if (!payload.assignments.length) {
    throw new Error("Selecione pelo menos uma ala para a reserva.");
  }

  const assignmentTotal = payload.assignments.reduce((sum, assignment) => sum + assignment.petCount, 0);
  if (assignmentTotal !== payload.petCount) {
    throw new Error("Quantidade de pets não confere com a divisão entre alas.");
  }

  payload.assignments.forEach((assignment, index) => {
    if (assignment.petDetails.length !== assignment.petCount) {
      throw new Error(`Quantidade de pets não confere no segmento ${index + 1}.`);
    }
  });

  if (payload.checkOutDate <= payload.checkInDate) {
    throw new Error("A data de saída precisa ser depois da data de entrada.");
  }

  const wingIds = Array.from(new Set(payload.assignments.map((assignment) => assignment.wingId)));
  const wings = await deps.loadWings(payload.hotel.id, wingIds, serverClient);
  const wingMap = new Map<string, WingWithRelations>();
  wings.forEach((wing) => wingMap.set(wing.id, wing));

  if (wingMap.size !== wingIds.length) {
    throw new Error("Alguma das alas selecionadas não foi encontrada ou está inativa.");
  }

  const allocationGroupId =
    payload.assignments.length > 1 ? payload.allocationGroupId ?? randomUUID() : payload.allocationGroupId ?? null;
  const holdDuration = payload.hotel.reservation_hold_hours ?? 24;
  const isInternal = payload.source === "internal";
  const wingReservationCache = new Map<string, Awaited<ReturnType<typeof fetchWingReservations>>>();

  const tutor = await deps.findOrCreateTutor(
    {
      hotelId: payload.hotel.id,
      fullName: payload.tutorName,
      whatsapp: payload.tutorWhatsapp,
      email: payload.tutorEmail ?? null,
      notes: payload.notes ?? null,
    },
    serviceClient,
  );

  const flatPetDescriptors = payload.assignments.flatMap((assignment) => assignment.petDetails);
  const validPetDescriptors = flatPetDescriptors
    .filter((pet): pet is typeof pet & { name: string; species: NonNullable<typeof pet.species> } =>
      Boolean(pet.name) && Boolean(pet.species)
    )
    .map((pet) => ({
      name: pet.name,
      species: pet.species,
      notes: pet.notes ?? null,
    }));

  const petRecords = await deps.ensurePetsForTutor(
    {
      hotelId: payload.hotel.id,
      tutorId: tutor.id,
      pets: validPetDescriptors,
      client: serviceClient,
    },
  );

  const assignmentsWithPets = payload.assignments.map((assignment, assignmentIndex) => {
    const petsWithIds = assignment.petDetails.map((pet) => {
      if (!pet.name || !pet.species) {
        throw new Error(`Pet inválido: nome e espécie são obrigatórios.`);
      }
      const record = deps.getPetRecordByDescriptor(petRecords, { name: pet.name, species: pet.species });
      if (!record) {
        throw new Error(`Não foi possível relacionar o pet ${pet.name} ao tutor.`);
      }
      return {
        ...pet,
        name: pet.name,
        species: pet.species,
        petId: record.id,
      };
    });

    if (petsWithIds.length !== assignment.petCount) {
      throw new Error(`Quantidade de pets não confere no segmento ${assignmentIndex + 1}.`);
    }

    return {
      ...assignment,
      petDetails: petsWithIds,
    };
  });

  const createdReservationIds: string[] = [];

  try {
    for (const assignment of assignmentsWithPets) {
      const wing = wingMap.get(assignment.wingId)!;
      const speciesList = Array.from(
        new Set(assignment.petDetails.map((item) => item.species).filter((s): s is NonNullable<typeof s> => Boolean(s)))
      );

      if (!wingSupportsRequest({ wing, species: speciesList, petCount: assignment.petCount })) {
        throw new Error(`A ala ${wing.name} não suporta a quantidade ou espécie informada.`);
      }

      if (deps.isRangeBlocked(wing, payload.checkInDate, payload.checkOutDate)) {
        throw new Error(`A ala ${wing.name} está bloqueada para este período.`);
      }

      const holdExpiration = isInternal ? null : addHours(new Date(), holdDuration).toISOString();
      const cacheKey = `${wing.id}:${payload.checkInDate}:${payload.checkOutDate}`;
      const existingReservations =
        wingReservationCache.get(cacheKey) ??
        (await deps.fetchWingReservations({
          hotelId: payload.hotel.id,
          wingId: wing.id,
          cache: wingReservationCache,
          dateRange: {
            start: payload.checkInDate,
            end: payload.checkOutDate,
          },
          client: serverClient,
        }));

      wingReservationCache.set(cacheKey, existingReservations);

      await deps.assertWingAvailability({
        reservations: existingReservations,
        wing,
        checkInDate: payload.checkInDate,
        checkOutDate: payload.checkOutDate,
        petCount: assignment.petCount,
        tutorId: tutor.id,
      });

      const quote = deps.calculateStayQuote({
        wing,
        petCount: assignment.petCount,
        checkInDate: payload.checkInDate,
        checkOutDate: payload.checkOutDate,
        pricingTiers: wing.pricing_tiers,
        specialRates: wing.special_rates,
      }) as StayQuote | null;

      if (!quote) {
        throw new Error(`Não foi possível calcular o valor da estadia na ala ${wing.name}.`);
      }

      const combinedNotes = [payload.notes, assignment.notes].filter(Boolean).join("\n\n") || null;

      const reservation = await deps.createReservation(
        {
          hotelId: payload.hotel.id,
          wingId: wing.id,
          allocationGroupId,
          checkInDate: payload.checkInDate,
          checkOutDate: payload.checkOutDate,
          petCount: assignment.petCount,
          petDetails: assignment.petDetails,
          tutorName: payload.tutorName,
          tutorWhatsapp: payload.tutorWhatsapp,
          tutorEmail: payload.tutorEmail || null,
          notes: combinedNotes,
          totalAmount: quote.totalAmount,
          nightlyRate: quote.nightlyAverage,
          holdExpiresAt: isInternal ? null : holdExpiration,
          tutorId: tutor.id,
          source: payload.source,
          status: isInternal ? "confirmed" : undefined,
        },
        serviceClient,
      );

      if (reservation?.id) {
        createdReservationIds.push(reservation.id);
        await deps.linkPetsToReservation(
          assignment.petDetails.map((pet) => ({
            reservationId: reservation.id,
            hotelId: payload.hotel.id,
            petId: pet.petId!,
            petName: pet.name ?? "Pet",
            species: pet.species!,
            notes: pet.notes ?? null,
          })),
          serviceClient,
        );
        existingReservations.push({
          id: reservation.id,
          pet_count: assignment.petCount,
          status: reservation.status,
          check_in_date: payload.checkInDate,
          check_out_date: payload.checkOutDate,
          hold_expires_at: holdExpiration,
          tutor_id: tutor.id,
        });
      }
    }
  } catch (error) {
    await deps.deleteReservations(createdReservationIds, serviceClient);
    throw error;
  }

  return {
    success: true,
    reservationIds: createdReservationIds,
    allocationGroupId,
  };
}
