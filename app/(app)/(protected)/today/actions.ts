'use server';

import { supabaseServiceRole } from "@/integrations/supabase/serviceRoleClient";
import type { Tables } from "@/integrations/supabase/types";
import { internalReservationSchema } from "@/lib/reservations/reservationSchemas";
import { processReservationCreation } from "@/lib/reservations/createReservationFlow";
import { searchTutors } from "@/lib/supabase/tutors";
import { requireAuth, requireUserHotel } from "@/lib/actions/commonActionUtils";

export async function createInternalReservation(rawInput: unknown) {
  const input = internalReservationSchema.parse(rawInput);

  const { user, serverClient, hotel } = await requireUserHotel("id, owner_id, reservation_hold_hours");

  // Verify this is the correct hotel
  if (hotel.id !== input.hotelId) {
    throw new Error("Você não tem permissão para criar reservas neste hotel.");
  }

  return processReservationCreation({
    payload: {
      hotel: hotel as Pick<Tables<"hotels">, "id" | "owner_id" | "reservation_hold_hours">,
      checkInDate: input.checkInDate,
      checkOutDate: input.checkOutDate,
      petCount: input.petCount,
      tutorName: input.tutorName,
      tutorWhatsapp: input.tutorWhatsapp,
      tutorEmail: input.tutorEmail || null,
      notes: input.notes ?? null,
      assignments: input.assignments,
      allocationGroupId: input.allocationGroupId,
      source: "internal",
    },
    serviceClient: supabaseServiceRole,
    serverClient,
  });
}

export async function searchTutorsAction(query: string) {
  const { hotel } = await requireUserHotel("id");

  return searchTutors({
    hotelId: hotel.id,
    query,
    limit: 10,
  });
}
