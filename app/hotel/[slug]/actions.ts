'use server';

import { randomUUID } from "crypto";
import { addHours } from "date-fns";
import { z } from "zod";
import { supabaseServer } from "@/integrations/supabase/serverClient";
import { supabaseServiceRole } from "@/integrations/supabase/serviceRoleClient";
import type { Database, Tables } from "@/integrations/supabase/types";
import { createReservation } from "@/lib/supabase/reservations";
import type { WingWithRelations } from "@/lib/supabase/wings";
import { calculateStayQuote, wingSupportsRequest } from "@/lib/capacity/capacityEngine";
import { findOrCreateTutor } from "@/lib/supabase/tutors";
import { ensurePetsForTutor, getPetRecordByDescriptor } from "@/lib/supabase/pets";
import { linkPetsToReservation } from "@/lib/supabase/reservationPets";
import {
  assertWingAvailability,
  fetchWingReservations,
  isRangeBlocked,
  type ReservationStatus,
  type WingReservationSnapshot,
} from "@/lib/reservations/reservationValidation";
import { publicReservationSchema } from "@/lib/reservations/reservationSchemas";


export async function submitReservationRequest(rawInput: unknown) {
  const input = publicReservationSchema.parse(rawInput);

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

  type MinimalHotel = Pick<Tables<"hotels">, "id" | "reservation_hold_hours">;

  const { data: hotel, error: hotelError } = await supabaseServer
    .from("hotels")
    .select("id, reservation_hold_hours")
    .eq("slug", input.slug)
    .eq("is_published", true)
    .maybeSingle<MinimalHotel>();

  if (hotelError) {
    throw hotelError;
  }
  if (!hotel) {
    throw new Error("Hotel não encontrado.");
  }

  const hotelRecord = hotel as MinimalHotel;

  const wingIds = Array.from(new Set(input.assignments.map((assignment) => assignment.wingId)));
  const { data: wingsRaw, error: wingsError } = (await supabaseServer
    .from("hotel_wings")
    .select(
      "*, special_rates:hotel_wing_special_rates(*), pricing_tiers:hotel_wing_pricing_tiers(*), blocked_periods:hotel_wing_blocked_periods(*)",
    )
    .eq("hotel_id", hotelRecord.id)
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
  const holdDuration = hotelRecord.reservation_hold_hours ?? 24;
  const wingReservationCache = new Map<string, Awaited<ReturnType<typeof fetchWingReservations>>>();

  const tutor = await findOrCreateTutor(
    {
      hotelId: hotelRecord.id,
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
      hotelId: hotelRecord.id,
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
        hotelId: hotelRecord.id,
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
          hotelId: hotelRecord.id,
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
          tutorId: tutor.id,
        },
        supabaseServiceRole,
      );

      if (reservation?.id) {
        createdReservationIds.push(reservation.id);
        await linkPetsToReservation(
          assignment.petDetails.map((pet) => ({
            reservationId: reservation.id,
            hotelId: hotelRecord.id,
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
