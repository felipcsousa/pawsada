import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Tables } from "@/integrations/supabase/types";
import { normalizePhoneNumber } from "@/lib/utils/phone";
import { normalizeTextKey } from "@/lib/utils/text";

export type TutorRecord = Tables<"hotel_tutors">;

export type TutorSearchResult = TutorRecord & {
  pet_count: number;
  last_reservation_date: string | null;
};

type TutorInput = {
  hotelId: string;
  fullName: string;
  whatsapp: string;
  email?: string | null;
  notes?: string | null;
};

const getClient = (client?: SupabaseClient<Database>) => client ?? supabase;

function buildTutorLookupKey(whatsapp: string) {
  return normalizePhoneNumber(whatsapp);
}

export async function findOrCreateTutor(input: TutorInput, client?: SupabaseClient<Database>) {
  const normalizedWhatsapp = buildTutorLookupKey(input.whatsapp);
  const normalizedName = normalizeTextKey(input.fullName);

  const existing = await getClient(client)
    .from("hotel_tutors")
    .select("*")
    .eq("hotel_id", input.hotelId)
    .eq("normalized_whatsapp", normalizedWhatsapp)
    .maybeSingle();

  if (existing.data) {
    const current = existing.data as TutorRecord;
    const needsUpdate =
      current.full_name !== input.fullName ||
      current.email !== (input.email ?? null) ||
      current.notes !== (input.notes ?? null);

    if (needsUpdate) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: updated, error: updateError } = await (getClient(client) as any)
        .from("hotel_tutors")
        .update({
          full_name: input.fullName,
          normalized_name: normalizedName,
          email: input.email ?? null,
          notes: input.notes ?? null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", current.id)
        .select("*")
        .maybeSingle();

      if (updateError) {
        throw updateError;
      }

      return updated as TutorRecord;
    }

    return current;
  }

  if (existing.error && existing.error.code !== "PGRST116") {
    throw existing.error;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (getClient(client) as any)
    .from("hotel_tutors")
    .insert({
      hotel_id: input.hotelId,
      full_name: input.fullName,
      normalized_name: normalizedName,
      whatsapp: input.whatsapp,
      normalized_whatsapp: normalizedWhatsapp,
      email: input.email ?? null,
      notes: input.notes ?? null,
    })
    .select("*")
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data as TutorRecord;
}

export async function searchTutors(params: {
  hotelId: string;
  query: string;
  limit?: number;
  client?: SupabaseClient<Database>;
}): Promise<TutorSearchResult[]> {
  const limit = params.limit ?? 10;
  const rawQuery = params.query.trim();
  const searchTerm = normalizeTextKey(rawQuery);
  const phoneTerm = buildTutorLookupKey(rawQuery);

  if (searchTerm.length < 2) {
    return [];
  }

  const supabaseClient = getClient(params.client);
  const filters = [
    `normalized_name.ilike.%${searchTerm}%`,
    `email.ilike.%${searchTerm}%`,
  ];

  if (phoneTerm.length >= 2) {
    filters.push(`normalized_whatsapp.ilike.%${phoneTerm}%`);
  }

  // Search for tutors by normalized name, normalized whatsapp, or email
  const { data: tutors, error: tutorsError } = await supabaseClient
    .from("hotel_tutors")
    .select("*")
    .eq("hotel_id", params.hotelId)
    .or(filters.join(","))
    .limit(limit)
    .order("last_seen_at", { ascending: false, nullsFirst: false });

  if (tutorsError) {
    throw tutorsError;
  }

  if (!tutors || tutors.length === 0) {
    return [];
  }

  const tutorIds = tutors.map((t) => t.id);

  // Get unique pet count per tutor from hotel_pet_tutors (true pet ownership)
  const { data: petTutorLinks, error: petLinksError } = await supabaseClient
    .from("hotel_pet_tutors")
    .select("tutor_id, pet_id")
    .in("tutor_id", tutorIds);

  if (petLinksError) {
    throw petLinksError;
  }

  // Get last reservation date for each tutor
  const { data: lastReservations, error: lastResError } = await supabaseClient
    .from("hotel_reservations")
    .select("tutor_id, check_in_date")
    .in("tutor_id", tutorIds)
    .order("check_in_date", { ascending: false });

  if (lastResError) {
    throw lastResError;
  }

  // Count unique pets per tutor
  const petCountByTutor = new Map<string, Set<string>>();
  petTutorLinks?.forEach((link) => {
    if (!petCountByTutor.has(link.tutor_id)) {
      petCountByTutor.set(link.tutor_id, new Set());
    }
    petCountByTutor.get(link.tutor_id)!.add(link.pet_id);
  });

  // ⚡ Bolt: Pre-compute last reservations map to change O(N*M) lookup inside map loop to O(N+M)
  const lastResMap = new Map<string, string>();
  if (lastReservations) {
    for (const lr of lastReservations) {
      if (lr.tutor_id && !lastResMap.has(lr.tutor_id)) {
        lastResMap.set(lr.tutor_id, lr.check_in_date);
      }
    }
  }

  // Build the results with unique pet counts and last reservation dates
  const results: TutorSearchResult[] = tutors.map((tutor) => {
    const uniquePets = petCountByTutor.get(tutor.id);
    const lastResDate = lastResMap.get(tutor.id);

    return {
      ...tutor,
      pet_count: uniquePets?.size ?? 0,
      last_reservation_date: lastResDate ?? null,
    };
  });

  return results;
}
