'use server';

import { headers } from "next/headers";
import { createSupabaseServerClient } from "@/integrations/supabase/serverClient";
import { supabaseServiceRole } from "@/integrations/supabase/serviceRoleClient";
import type { Tables } from "@/integrations/supabase/types";
import { publicReservationSchema } from "@/lib/reservations/reservationSchemas";
import { processReservationCreation } from "@/lib/reservations/createReservationFlow";
import {
  checkRateLimit,
  getClientIp,
  RateLimitError,
  RATE_LIMITS,
} from "@/lib/rateLimit";

type MinimalHotel = Pick<Tables<"hotels">, "id" | "reservation_hold_hours">;

export async function submitReservationRequest(rawInput: unknown) {
  // SEC-01: Rate limiting to prevent abuse (now using Vercel KV)
  const headersList = await headers();
  const clientIp = getClientIp(headersList);
  const rateLimitResult = await checkRateLimit(clientIp, RATE_LIMITS.publicReservation);

  if (!rateLimitResult.success) {
    throw new RateLimitError(rateLimitResult);
  }

  const input = publicReservationSchema.parse(rawInput);

  // SEC-02: Use factory with cookies for consistency
  const supabaseServer = await createSupabaseServerClient();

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

  return processReservationCreation({
    payload: {
      hotel,
      checkInDate: input.checkInDate,
      checkOutDate: input.checkOutDate,
      petCount: input.petCount,
      tutorName: input.tutorName,
      tutorWhatsapp: input.tutorWhatsapp,
      tutorEmail: input.tutorEmail || null,
      notes: input.notes ?? null,
      assignments: input.assignments,
      allocationGroupId: input.allocationGroupId,
      source: "public_form",
    },
    serviceClient: supabaseServiceRole,
    serverClient: supabaseServer,
  });
}
