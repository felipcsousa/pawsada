import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesUpdate } from "@/integrations/supabase/types";
import {
  buildHotelUpsertPayload,
  type HotelDraftInput,
} from "@/domains/hotels/payloads";
import { suggestAlternativeSlugs } from "@/lib/utils/slug";

export type HotelRecord = Tables<"hotels">;
export { buildHotelUpsertPayload, type HotelDraftInput };

export async function saveHotelDraft(input: HotelDraftInput) {
  const payload = buildHotelUpsertPayload(input);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from("hotels")
    .upsert(payload, { onConflict: "owner_id" })
    .select()
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

export async function checkSlugAvailability(slug: string, ignoreHotelId?: string) {
  const { data, error } = await supabase
    .from("hotels")
    .select("id, owner_id")
    .eq("slug", slug)
    .maybeSingle();

  if (error && error.code !== "PGRST116") {
    throw error;
  }

  const record = data as HotelRecord | null;

  if (!record) return { available: true, suggestions: [] };
  if (ignoreHotelId && record.id === ignoreHotelId) return { available: true, suggestions: [] };

  return { available: false, suggestions: suggestAlternativeSlugs(slug) };
}

export async function publishHotel(input: HotelDraftInput & { slug: string }) {
  const payload = buildHotelUpsertPayload({ ...input, isPublished: true, slug: input.slug });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from("hotels")
    .upsert(payload, { onConflict: "owner_id" })
    .select()
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}

async function fetchHotelBySlug(slug: string) {
  const { data, error } = await supabase
    .from("hotels")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (error && error.code !== "PGRST116") {
    throw error;
  }

  return data;
}

async function convertToWebP(file: File): Promise<Blob> {
  const imageBitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = imageBitmap.width;
  canvas.height = imageBitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Não foi possível preparar conversão da imagem.");
  }
  ctx.drawImage(imageBitmap, 0, 0);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Falha ao gerar WebP."));
        }
      },
      "image/webp",
      0.9,
    );
  });
}

export async function uploadHotelCover(file: File, ownerId: string, slug: string) {
  const webpBlob = await convertToWebP(file);
  const path = `${ownerId}/${slug}.webp`;

  const { error } = await supabase.storage
    .from("hotel-covers")
    .upload(path, webpBlob, {
      contentType: "image/webp",
      upsert: true,
    });

  if (error) {
    throw error;
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("hotel-covers").getPublicUrl(path);

  return publicUrl;
}

export async function uploadHotelLogo(file: File, ownerId: string, slug: string) {
  const webpBlob = await convertToWebP(file);
  const path = `${ownerId}/${slug}-logo.webp`;

  const { error } = await supabase.storage
    .from("hotel-covers")
    .upload(path, webpBlob, {
      contentType: "image/webp",
      upsert: true,
    });

  if (error) {
    throw error;
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from("hotel-covers").getPublicUrl(path);

  return publicUrl;
}

export async function fetchHotelByOwner(ownerId: string) {
  const { data, error } = await supabase
    .from("hotels")
    .select("*")
    .eq("owner_id", ownerId)
    .maybeSingle();

  if (error && error.code !== "PGRST116") {
    throw error;
  }

  return data as HotelRecord | null;
}

export async function updateHotel(
  id: string,
  updates: Partial<
    Pick<
      TablesUpdate<"hotels">,
      | "show_whatsapp_public"
      | "show_email_public"
      | "show_hours_public"
      | "show_description_public"
      | "requires_vaccination"
      | "check_in_time"
      | "check_out_time"
      | "description"
      | "notes"
      | "cover_image_url"
      | "accent_color"
      | "logo_url"
      | "is_published"
    >
  >,
) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from("hotels")
    .update(updates)
    .eq("id", id)
    .select()
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
}
