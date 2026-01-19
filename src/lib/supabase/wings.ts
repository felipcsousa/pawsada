import { supabase } from "@/integrations/supabase/client";
import type {
  Database,
  Tables,
  TablesInsert,
  TablesUpdate,
} from "@/integrations/supabase/types";
import type { SupabaseClient } from "@supabase/supabase-js";

export type WingRecord = Tables<"hotel_wings">;
export type SpecialRateRecord = Tables<"hotel_wing_special_rates">;
export type PricingTierRecord = Tables<"hotel_wing_pricing_tiers">;
export type BlockedPeriodRecord = Tables<"hotel_wing_blocked_periods">;

export type WingWithRelations = WingRecord & {
  special_rates: SpecialRateRecord[];
  pricing_tiers: PricingTierRecord[];
  blocked_periods: BlockedPeriodRecord[];
};

export type WingInput = {
  id?: string;
  hotelId: string;
  name: string;
  description?: string | null;
  allowedSpecies: Database["public"]["Enums"]["pet_species"][];
  capacityControl?: boolean;
  maxPets: number;
  sharingPolicy: Database["public"]["Enums"]["wing_sharing_policy"];
  pricingStrategy: Database["public"]["Enums"]["wing_pricing_strategy"];
  baseDailyRate?: number;
  pricePerPet?: number;
  additionalPetRate?: number | null;
  maxPetsPerReservation?: number | null;
  allowMixedTutors?: boolean;
  notes?: string | null;
  isActive?: boolean;
};

export type SpecialRateInput = {
  id?: string;
  wingId: string;
  startDate: string;
  endDate: string;
  pricingStrategy?: Database["public"]["Enums"]["wing_pricing_strategy"] | null;
  baseDailyRate?: number | null;
  pricePerPet?: number | null;
  additionalPetRate?: number | null;
  label?: string | null;
};

export type PricingTierInput = {
  id?: string;
  wingId: string;
  minPets?: number;
  maxPets: number;
  pricePerPet?: number | null;
  totalPrice?: number | null;
};

const getClient = (client?: SupabaseClient<Database>) => client ?? supabase;

function mapWingInput(input: WingInput): TablesInsert<"hotel_wings"> & TablesUpdate<"hotel_wings"> {
  return {
    id: input.id,
    hotel_id: input.hotelId,
    name: input.name,
    description: input.description ?? null,
    allowed_species: input.allowedSpecies,
    capacity_control: input.capacityControl ?? true,
    max_pets: input.maxPets,
    sharing_policy: input.sharingPolicy,
    pricing_strategy: input.pricingStrategy,
    base_daily_rate: input.baseDailyRate ?? 0,
    price_per_pet: input.pricePerPet ?? 0,
    additional_pet_rate: input.additionalPetRate ?? null,
    max_pets_per_reservation: input.maxPetsPerReservation ?? null,
    allow_mixed_tutors: input.allowMixedTutors ?? false,
    notes: input.notes ?? null,
    is_active: input.isActive ?? true,
  };
}

export async function upsertWing(input: WingInput, client?: SupabaseClient<Database>) {
  const payload = mapWingInput(input);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (getClient(client) as any)
    .from("hotel_wings")
    .upsert(payload, { onConflict: "id" })
    .select("*, special_rates:hotel_wing_special_rates(*), pricing_tiers:hotel_wing_pricing_tiers(*), blocked_periods:hotel_wing_blocked_periods(*)")
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data as WingWithRelations | null;
}

export async function deleteWing(wingId: string, client?: SupabaseClient<Database>) {
  const { error } = await getClient(client)
    .from("hotel_wings")
    .delete()
    .eq("id", wingId);

  if (error) {
    throw error;
  }
}

export async function fetchWingsByHotel(
  hotelId: string,
  client?: SupabaseClient<Database>,
  options?: { onlyActive?: boolean },
) {
  let query = getClient(client)
    .from("hotel_wings")
    .select("*, special_rates:hotel_wing_special_rates(*), pricing_tiers:hotel_wing_pricing_tiers(*), blocked_periods:hotel_wing_blocked_periods(*)")
    .eq("hotel_id", hotelId)
    .order("created_at", { ascending: true });

  if (options?.onlyActive) {
    query = query.eq("is_active", true);
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  return (data ?? []) as WingWithRelations[];
}

async function upsertSpecialRate(input: SpecialRateInput, client?: SupabaseClient<Database>) {
  const payload: TablesInsert<"hotel_wing_special_rates"> & TablesUpdate<"hotel_wing_special_rates"> = {
    id: input.id,
    wing_id: input.wingId,
    start_date: input.startDate,
    end_date: input.endDate,
    pricing_strategy: input.pricingStrategy ?? null,
    base_daily_rate: input.baseDailyRate ?? null,
    price_per_pet: input.pricePerPet ?? null,
    additional_pet_rate: input.additionalPetRate ?? null,
    label: input.label ?? null,
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (getClient(client) as any)
    .from("hotel_wing_special_rates")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data as SpecialRateRecord | null;
}

async function deleteSpecialRate(id: string, client?: SupabaseClient<Database>) {
  const { error } = await getClient(client)
    .from("hotel_wing_special_rates")
    .delete()
    .eq("id", id);

  if (error) {
    throw error;
  }
}

async function upsertPricingTier(input: PricingTierInput, client?: SupabaseClient<Database>) {
  const payload: TablesInsert<"hotel_wing_pricing_tiers"> & TablesUpdate<"hotel_wing_pricing_tiers"> = {
    id: input.id,
    wing_id: input.wingId,
    min_pets: input.minPets ?? 1,
    max_pets: input.maxPets,
    price_per_pet: input.pricePerPet ?? null,
    total_price: input.totalPrice ?? null,
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (getClient(client) as any)
    .from("hotel_wing_pricing_tiers")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data as PricingTierRecord | null;
}

async function deletePricingTier(id: string, client?: SupabaseClient<Database>) {
  const { error } = await getClient(client)
    .from("hotel_wing_pricing_tiers")
    .delete()
    .eq("id", id);

  if (error) {
    throw error;
  }
}

async function createBlockedPeriod(
  input: {
    wingId: string;
    startDate: string;
    endDate: string;
    reason?: string | null;
  },
  client?: SupabaseClient<Database>,
) {
  const payload: TablesInsert<"hotel_wing_blocked_periods"> = {
    wing_id: input.wingId,
    start_date: input.startDate,
    end_date: input.endDate,
    reason: input.reason ?? null,
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (getClient(client) as any)
    .from("hotel_wing_blocked_periods")
    .insert(payload)
    .select("*")
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data as BlockedPeriodRecord | null;
}

async function deleteBlockedPeriod(id: string, client?: SupabaseClient<Database>) {
  const { error } = await getClient(client)
    .from("hotel_wing_blocked_periods")
    .delete()
    .eq("id", id);

  if (error) {
    throw error;
  }
}
