import type { TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { generateSlug } from "@/lib/utils/slug";

export type HotelDraftInput = {
  id?: string | null;
  ownerId: string;
  step1: {
    hotelName: string;
    address: {
      cep: string;
      street: string;
      number: string;
      neighborhood: string;
      city: string;
      state: string;
    };
    whatsapp: string;
    showWhatsappPublic: boolean;
    email: string;
    showEmailPublic: boolean;
    checkInTime: string;
    checkOutTime: string;
    showHoursPublic: boolean;
  };
  step2?: {
    acceptsDogs: boolean;
    acceptsCats: boolean;
    dogSizes: ("small" | "medium" | "large")[];
    notes?: string;
  } | null;
  step3?: {
    requiresVaccination: boolean;
    description: string;
    showDescriptionPublic: boolean;
    coverImageUrl?: string | null;
  } | null;
  slug?: string | null;
  originalSlug?: string | null;
  isPublished?: boolean;
  accentColor?: string | null;
};

export function buildHotelUpsertPayload(input: HotelDraftInput): TablesInsert<"hotels"> & TablesUpdate<"hotels"> {
  const slug = input.slug ?? generateSlug(input.step1.hotelName);
  const originalSlug = input.originalSlug ?? slug;

  return {
    id: input.id ?? undefined,
    owner_id: input.ownerId,
    name: input.step1.hotelName,
    slug,
    original_slug: originalSlug,
    description: input.step3?.description ?? "",
    requires_vaccination: input.step3?.requiresVaccination ?? true,
    show_whatsapp_public: input.step1.showWhatsappPublic,
    show_email_public: input.step1.showEmailPublic,
    show_hours_public: input.step1.showHoursPublic,
    show_description_public: input.step3?.showDescriptionPublic ?? true,
    whatsapp: input.step1.whatsapp,
    email: input.step1.email,
    check_in_time: input.step1.checkInTime,
    check_out_time: input.step1.checkOutTime,
    accepts_dogs: input.step2?.acceptsDogs ?? false,
    dog_sizes: input.step2?.dogSizes ?? [],
    accepts_cats: input.step2?.acceptsCats ?? false,
    notes: input.step2?.notes ?? null,
    address: input.step1.address,
    cover_image_url: input.step3?.coverImageUrl ?? null,
    is_published: input.isPublished ?? false,
    accent_color: input.accentColor ?? null,
  };
}
