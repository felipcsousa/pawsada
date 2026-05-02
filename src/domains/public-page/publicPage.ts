import { unstable_cache } from "next/cache";
import { getSupabaseStaticClient } from "@/integrations/supabase/serverClient";
import type { Tables } from "@/integrations/supabase/types";
import type { WingWithRelations } from "@/domains/wings";
import {
  buildAvailabilityPayloads,
  type AvailabilityReservation,
  type WingAvailabilityPayload,
} from "@/domains/reservations";

export const PUBLIC_PAGE_REVALIDATE_SECONDS = 300;

export type PublicHotelRecord = Tables<"hotels">;

export type PublicAvailabilityRow = {
  wing_id: string;
  check_in_date: string;
  check_out_date: string;
  pet_count: number;
  status: string;
  hold_expires_at: string | null;
};

export type PublicHotelPageData = {
  hotel: PublicHotelRecord;
  wings: WingWithRelations[];
  reservations: PublicAvailabilityRow[];
  wingsWithAvailability: WingAvailabilityPayload[];
};

export const fetchPublishedHotelBySlug = unstable_cache(async (slug: string) => {
  const { data, error } = await getSupabaseStaticClient()
    .from("hotels")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (error && error.code !== "PGRST116") {
    throw error;
  }

  return data as PublicHotelRecord | null;
}, ["hotel-by-slug"], { revalidate: PUBLIC_PAGE_REVALIDATE_SECONDS });

export const fetchPublicHotelWings = unstable_cache(async (hotelId: string) => {
  const { data, error } = await getSupabaseStaticClient()
    .from("hotel_wings")
    .select("*, special_rates:hotel_wing_special_rates(*), pricing_tiers:hotel_wing_pricing_tiers(*), blocked_periods:hotel_wing_blocked_periods(*)")
    .eq("hotel_id", hotelId)
    .eq("is_active", true)
    .order("max_pets", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as WingWithRelations[];
}, ["hotel-wings"], { revalidate: PUBLIC_PAGE_REVALIDATE_SECONDS });

export async function fetchPublicAvailabilityReservations(
  hotelId: string,
  availabilityStartIso: string,
  availabilityEndIso: string,
) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (getSupabaseStaticClient() as any)
    .rpc("get_hotel_availability", {
      p_hotel_id: hotelId,
      p_start_date: availabilityStartIso,
      p_end_date: availabilityEndIso,
    });

  if (error) {
    throw error;
  }

  return (data ?? []) as PublicAvailabilityRow[];
}

export async function getPublicHotelPageData(
  slug: string,
  availabilityStartIso: string,
  availabilityEndIso: string,
): Promise<PublicHotelPageData | null> {
  const hotel = await fetchPublishedHotelBySlug(slug);

  if (!hotel) {
    return null;
  }

  const [wings, reservations] = await Promise.all([
    fetchPublicHotelWings(hotel.id),
    fetchPublicAvailabilityReservations(hotel.id, availabilityStartIso, availabilityEndIso),
  ]);

  const wingsWithAvailability = buildAvailabilityPayloads({
    wings,
    reservations: reservations as AvailabilityReservation[],
    startDate: availabilityStartIso,
    endDate: availabilityEndIso,
    alertThreshold: hotel.capacity_alert_threshold ?? 80,
  });

  return {
    hotel,
    wings,
    reservations,
    wingsWithAvailability,
  };
}
