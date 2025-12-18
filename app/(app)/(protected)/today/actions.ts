'use server';

import { randomUUID } from "crypto";
import { addHours } from "date-fns";
import { z } from "zod";
import { supabaseServer } from "@/integrations/supabase/serverClient";
import { supabaseServiceRole } from "@/integrations/supabase/serviceRoleClient";
import type { Tables } from "@/integrations/supabase/types";
import { calculateStayQuote, wingSupportsRequest } from "@/lib/capacity/capacityEngine";
import { createReservation } from "@/lib/supabase/reservations";
import { findOrCreateTutor } from "@/lib/supabase/tutors";
import { ensurePetsForTutor, getPetRecordByDescriptor } from "@/lib/supabase/pets";
import { linkPetsToReservation } from "@/lib/supabase/reservationPets";
import type { WingWithRelations } from "@/lib/supabase/wings";
import {
  assertWingAvailability,
  fetchWingReservations,
  isRangeBlocked,
  type ReservationStatus,
  type WingReservationSnapshot,
} from "@/lib/reservations/reservationValidation";
import { internalReservationSchema } from "@/lib/reservations/reservationSchemas";


export async function createInternalReservation(rawInput: unknown) {
  const input = internalReservationSchema.parse(rawInput);

  const {
    data: authData,
    error: authError,
  } = await supabaseServer.auth.getUser();

  if (authError) {
    throw authError;
  }
  if (!authData?.user) {
    throw new Error("É preciso estar autenticado para criar reservas.");
  }

  type MinimalHotel = Pick<Tables<"hotels">, "id" | "owner_id" | "reservation_hold_hours" | "is_published">;

  const { data: hotel, error: hotelError } = await supabaseServer
    .from("hotels")
    .select("id, owner_id, reservation_hold_hours, is_published")
    .eq("id", input.hotelId)
    .maybeSingle<MinimalHotel>();

  if (hotelError) {
    throw hotelError;
  }
  if (!hotel) {
    throw new Error("Hotel não encontrado.");
  }
  if (hotel.owner_id !== authData.user.id) {
    throw new Error("Você não tem permissão para criar reservas neste hotel.");
  }
  if (!hotel.is_published) {
    throw new Error("Publique o hotel antes de criar reservas internas.");
  }

  const assignmentTotal = input.assignments.reduce((sum, assignment) => sum + assignment.petCount, 0);
  if (assignmentTotal !== input.petCount) {
    throw new Error("Quantidade de pets não confere com a divisão entre alas.");
  }

  input.assignments.forEach((assignment, index) => {
    if (assignment.petDetails.length !== assignment.petCount) {
      throw new Error(`Quantidade de pets não confere no segmento ${index + 1}.`);
    }
  });

  if (input.checkOutDate <= input.checkInDate) {
    throw new Error("A data de saída precisa ser depois da data de entrada.");
  }

  const wingIds = Array.from(new Set(input.assignments.map((assignment) => assignment.wingId)));
  const { data: wingsRaw, error: wingsError } = (await supabaseServer
    .from("hotel_wings")
    .select(
      "*, special_rates:hotel_wing_special_rates(*), pricing_tiers:hotel_wing_pricing_tiers(*), blocked_periods:hotel_wing_blocked_periods(*)",
    )
    .eq("hotel_id", hotel.id)
    .in("id", wingIds)) as {
      data: WingWithRelations[] | null; error: Error | null;
    };

  if (wingsError) {
    throw wingsError;
  }

  const wingMap = new Map<string, WingWithRelations>();
  (wingsRaw ?? []).forEach((wing) => {
    wingMap.set(wing.id, wing as WingWithRelations);
  });

  if (wingMap.size !== wingIds.length) {
    throw new Error("Alguma das alas selecionadas não foi encontrada.");
  }

  const allocationGroupId = input.assignments.length > 1 ? input.allocationGroupId ?? randomUUID() : null;
  const createdReservationIds: string[] = [];
  const holdDuration = hotel.reservation_hold_hours ?? 24;
  const wingReservationCache = new Map<string, Awaited<ReturnType<typeof fetchWingReservations>>>();

  const tutor = await findOrCreateTutor(
    {
      hotelId: hotel.id,
      fullName: input.tutorName,
      whatsapp: input.tutorWhatsapp,
      email: input.tutorEmail ?? null,
      notes: input.notes ?? null,
    },
    supabaseServiceRole,
  );

  const flatPetDescriptors = input.assignments.flatMap((assignment) => assignment.petDetails);
  const petRecords = await ensurePetsForTutor(
    {
      hotelId: hotel.id,
      tutorId: tutor.id,
      pets: flatPetDescriptors.map((pet) => ({
        name: pet.name,
        species: pet.species,
        notes: pet.notes ?? null,
      })),
      client: supabaseServiceRole,
    },
  );

  const assignmentsWithPets = input.assignments.map((assignment, assignmentIndex) => {
    const petsWithIds = assignment.petDetails.map((pet) => {
      const record = getPetRecordByDescriptor(petRecords, { name: pet.name, species: pet.species });
      if (!record) {
        throw new Error(`Não foi possível relacionar o pet ${pet.name} ao tutor.`);
      }
      return {
        ...pet,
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

  try {
    for (const assignment of assignmentsWithPets) {
      const wing = wingMap.get(assignment.wingId)!;
      const speciesList = Array.from(new Set(assignment.petDetails.map((item) => item.species)));

      if (!wingSupportsRequest({ wing, species: speciesList, petCount: assignment.petCount })) {
        throw new Error(`A ala ${wing.name} não suporta a quantidade ou espécie informada.`);
      }

      if (isRangeBlocked(wing, input.checkInDate, input.checkOutDate)) {
        throw new Error(`A ala ${wing.name} está bloqueada para este período.`);
      }

      const holdExpiration = addHours(new Date(), holdDuration).toISOString();
      const existingReservations = await fetchWingReservations({
        hotelId: hotel.id,
        wingId: wing.id,
        cache: wingReservationCache,
      });

      assertWingAvailability({
        reservations: existingReservations,
        wing,
        checkInDate: input.checkInDate,
        checkOutDate: input.checkOutDate,
        petCount: assignment.petCount,
        tutorId: tutor.id,
      });

      const quote = calculateStayQuote({
        wing,
        petCount: assignment.petCount,
        checkInDate: input.checkInDate,
        checkOutDate: input.checkOutDate,
        pricingTiers: wing.pricing_tiers,
        specialRates: wing.special_rates,
      });

      if (!quote) {
        throw new Error(`Não foi possível calcular o valor da estadia na ala ${wing.name}.`);
      }

      const combinedNotes = [input.notes, assignment.notes].filter(Boolean).join("\n\n") || null;

      const reservation = await createReservation(
        {
          hotelId: hotel.id,
          wingId: wing.id,
          allocationGroupId,
          checkInDate: input.checkInDate,
          checkOutDate: input.checkOutDate,
          petCount: assignment.petCount,
          petDetails: assignment.petDetails,
          tutorName: input.tutorName,
          tutorWhatsapp: input.tutorWhatsapp,
          tutorEmail: input.tutorEmail || null,
          notes: combinedNotes,
          totalAmount: quote.totalAmount,
          nightlyRate: quote.nightlyAverage,
          holdExpiresAt: holdExpiration,
          source: "internal",
        },
        supabaseServiceRole,
      );

      if (reservation?.id) {
        createdReservationIds.push(reservation.id);
        await linkPetsToReservation(
          assignment.petDetails.map((pet) => ({
            reservationId: reservation.id,
            hotelId: hotel.id,
            petId: pet.petId,
            petName: pet.name,
            species: pet.species,
            notes: pet.notes ?? null,
          })),
          supabaseServiceRole,
        );
        existingReservations.push({
          id: reservation.id,
          pet_count: assignment.petCount,
          status: reservation.status,
          check_in_date: input.checkInDate,
          check_out_date: input.checkOutDate,
          hold_expires_at: holdExpiration,
          tutor_id: tutor.id,
        });
      }
    }
  } catch (error) {
    if (createdReservationIds.length) {
      await supabaseServiceRole.from("hotel_reservations").delete().in("id", createdReservationIds);
    }
    throw error;
  }

  return {
    success: true,
    reservationIds: createdReservationIds,
    allocationGroupId,
  } as const;
}
