'use server';

import { randomUUID } from "crypto";
import { addDays, addHours, eachDayOfInterval, parseISO } from "date-fns";
import { z } from "zod";
import { supabaseServer } from "@/integrations/supabase/serverClient";
import { supabaseServiceRole } from "@/integrations/supabase/serviceRoleClient";
import { calculateStayQuote, wingSupportsRequest } from "@/lib/capacity/capacityEngine";
import { createReservation, type ReservationStatus } from "@/lib/supabase/reservations";
import type { WingWithRelations } from "@/lib/supabase/wings";

const speciesValues = ["dog", "cat"] as const;
const speciesEnum = z.enum(speciesValues);

const assignmentSchema = z.object({
  wingId: z.string().uuid(),
  petCount: z.number().int().positive(),
  petDetails: z
    .array(
      z.object({
        species: speciesEnum,
        count: z.number().int().positive(),
      }),
    )
    .min(1),
  notes: z.string().max(500).optional().or(z.literal("")),
});

const reservationSchema = z.object({
  hotelId: z.string().uuid(),
  checkInDate: z.string().min(10),
  checkOutDate: z.string().min(10),
  petCount: z.number().int().positive(),
  tutorName: z.string().min(2),
  tutorWhatsapp: z.string().min(10),
  tutorEmail: z.string().email().optional().or(z.literal("")),
  notes: z.string().max(500).optional().or(z.literal("")),
  allocationGroupId: z.string().uuid().optional(),
  assignments: z.array(assignmentSchema).min(1),
});

export async function createInternalReservation(rawInput: unknown) {
  const input = reservationSchema.parse(rawInput);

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

  const { data: hotel, error: hotelError } = await supabaseServer
    .from("hotels")
    .select("id, owner_id, reservation_hold_hours")
    .eq("id", input.hotelId)
    .maybeSingle();

  if (hotelError) {
    throw hotelError;
  }
  if (!hotel) {
    throw new Error("Hotel não encontrado.");
  }
  if (hotel.owner_id !== authData.user.id) {
    throw new Error("Você não tem permissão para criar reservas neste hotel.");
  }

  const assignmentTotal = input.assignments.reduce((sum, assignment) => sum + assignment.petCount, 0);
  if (assignmentTotal !== input.petCount) {
    throw new Error("Quantidade de pets não confere com a divisão entre alas.");
  }

  input.assignments.forEach((assignment, index) => {
    const detailTotal = assignment.petDetails.reduce((sum, item) => sum + item.count, 0);
    if (detailTotal !== assignment.petCount) {
      throw new Error(`Quantidade de pets não confere no segmento ${index + 1}.`);
    }
  });

  if (input.checkOutDate <= input.checkInDate) {
    throw new Error("A data de saída precisa ser depois da data de entrada.");
  }

  const wingIds = Array.from(new Set(input.assignments.map((assignment) => assignment.wingId)));
  const { data: wingsRaw, error: wingsError } = await supabaseServer
    .from("hotel_wings")
    .select(
      "*, special_rates:hotel_wing_special_rates(*), pricing_tiers:hotel_wing_pricing_tiers(*), blocked_periods:hotel_wing_blocked_periods(*)",
    )
    .eq("hotel_id", hotel.id)
    .in("id", wingIds);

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

  try {
    for (const assignment of input.assignments) {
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
        existingReservations.push({
          id: reservation.id,
          pet_count: assignment.petCount,
          status: reservation.status,
          check_in_date: input.checkInDate,
          check_out_date: input.checkOutDate,
          hold_expires_at: holdExpiration,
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

async function fetchWingReservations({
  hotelId,
  wingId,
  cache,
}: {
  hotelId: string;
  wingId: string;
  cache: Map<string, Array<WingReservationSnapshot>>;
}) {
  if (cache.has(wingId)) {
    return cache.get(wingId)!;
  }

  const { data, error } = await supabaseServer
    .from("hotel_reservations")
    .select("id, status, pet_count, check_in_date, check_out_date, hold_expires_at")
    .eq("hotel_id", hotelId)
    .eq("wing_id", wingId)
    .in("status", ["pending_owner_confirmation", "owner_contacted", "confirmed"]);

  if (error) {
    throw error;
  }

  const payload = (data ?? []) as WingReservationSnapshot[];
  cache.set(wingId, payload);
  return payload;
}

type WingReservationSnapshot = {
  id: string;
  status: ReservationStatus;
  pet_count: number;
  check_in_date: string;
  check_out_date: string;
  hold_expires_at: string | null;
};

function assertWingAvailability({
  reservations,
  wing,
  checkInDate,
  checkOutDate,
  petCount,
}: {
  reservations: WingReservationSnapshot[];
  wing: WingWithRelations;
  checkInDate: string;
  checkOutDate: string;
  petCount: number;
}) {
  const nights = eachDayOfInterval({ start: parseISO(checkInDate), end: addDays(parseISO(checkOutDate), -1) });
  nights.forEach((night) => {
    let hardReserved = 0;

    reservations.forEach((reservation) => {
      if (!isDateWithinReservation(night, reservation.check_in_date, reservation.check_out_date)) return;
      if (reservation.status === "confirmed" || reservation.status === "owner_contacted") {
        hardReserved += reservation.pet_count;
      }
    });

    if (hardReserved + petCount > wing.max_pets) {
      throw new Error(`Sem disponibilidade suficiente em ${wing.name} para ${formatIsoDate(night)}.`);
    }
  });
}

function isDateWithinReservation(target: Date, startIso: string, endIso: string) {
  const start = parseISO(startIso);
  const end = parseISO(endIso);
  return target >= start && target < end;
}

function isRangeBlocked(wing: WingWithRelations, checkInIso: string, checkOutIso: string) {
  if (!wing.blocked_periods?.length) return false;
  const start = parseISO(checkInIso);
  const end = parseISO(checkOutIso);

  return wing.blocked_periods.some((period) => {
    const blockStart = parseISO(period.start_date);
    const blockEnd = addDays(parseISO(period.end_date), 1);
    return blockStart < end && start < blockEnd;
  });
}

function formatIsoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}
