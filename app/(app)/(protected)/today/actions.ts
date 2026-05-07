'use server';

import { supabaseServiceRole } from "@/integrations/supabase/serviceRoleClient";
import type { Tables } from "@/integrations/supabase/types";
import { internalReservationSchema } from "@/domains/reservations";
import { processReservationCreation } from "@/domains/reservations";
import { searchTutors } from "@/domains/clients";
import { requireHotelOwner } from "@/lib/actions/commonActionUtils";

export async function createInternalReservation(rawInput: unknown) {
  const input = internalReservationSchema.parse(rawInput);

  const { user, serverClient, hotel } = await requireHotelOwner(input.hotelId);

  // Fetch additional hotel fields needed for reservation creation
  const { data: hotelDetails, error: hotelDetailsError } = await supabaseServiceRole
    .from("hotels")
    .select("reservation_hold_hours")
    .eq("id", input.hotelId)
    .maybeSingle();

  if (hotelDetailsError) {
    throw hotelDetailsError;
  }
  if (!hotelDetails) {
    throw new Error("Hotel não encontrado.");
  }

  return processReservationCreation({
    payload: {
      hotel: {
        ...hotel,
        reservation_hold_hours: hotelDetails.reservation_hold_hours,
      } as Pick<Tables<"hotels">, "id" | "owner_id" | "reservation_hold_hours">,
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

export async function searchTutorsAction(hotelId: string, query: string) {
  const { hotel, serverClient } = await requireHotelOwner(hotelId);

  return searchTutors({
    hotelId: hotel.id,
    query,
    limit: 10,
    client: serverClient,
  });
}
