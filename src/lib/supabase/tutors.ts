import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Database, Tables } from "@/integrations/supabase/types";
import { normalizePhoneNumber } from "@/lib/utils/phone";
import { normalizeTextKey } from "@/lib/utils/text";

export type TutorRecord = Tables<"hotel_tutors">;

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
