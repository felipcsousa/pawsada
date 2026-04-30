import { addDays, eachDayOfInterval, parseISO, format } from "date-fns";
import type { Database } from "@/integrations/supabase/types";
import type { WingAvailabilityDay } from "@/domains/reservations/services/capacityEngine";
import type { WingWithRelations } from "@/lib/supabase/wings";

export type WingAvailabilityPayload = WingWithRelations & {
  availability: WingAvailabilityDay[];
};

export type AllocationResult =
  | {
    status: "success";
    assignments: Array<{ wing: WingAvailabilityPayload; petCount: number }>;
  }
  | {
    status: "unavailable";
    reason: "NO_WINGS_FOR_SPECIES" | "EXCEEDS_CAPACITY" | "DATES_UNAVAILABLE" | "WING_SELECTION_REQUIRED";
    capacity?: number;
  };

type WingSharingPolicy = Database["public"]["Enums"]["wing_sharing_policy"];
type Species = Database["public"]["Enums"]["pet_species"];

export function determineAllocation(params: {
  wings: WingAvailabilityPayload[];
  species: Species;
  petCount: number;
  checkIn: string;
  checkOut: string;
}): AllocationResult {
  if (params.petCount <= 0) {
    return { status: "unavailable", reason: "EXCEEDS_CAPACITY", capacity: 0 };
  }

  const nights = buildNightRange(params.checkIn, params.checkOut);
  if (!nights.length) {
    return { status: "unavailable", reason: "DATES_UNAVAILABLE" };
  }

  const speciesWings = params.wings
    .filter((wing) => wing.allowed_species.includes(params.species))
    .sort(sortWingsByPriority);

  if (!speciesWings.length) {
    return { status: "unavailable", reason: "NO_WINGS_FOR_SPECIES" };
  }

  const wingsWithCapacity = speciesWings.map((wing) => ({
    wing,
    maxAssignable: getMaxAssignablePets(wing, nights),
  }));

  const totalCapacity = wingsWithCapacity.reduce((sum, item) => sum + item.maxAssignable, 0);

  if (totalCapacity <= 0) {
    return { status: "unavailable", reason: "DATES_UNAVAILABLE" };
  }

  if (params.petCount > totalCapacity) {
    return { status: "unavailable", reason: "EXCEEDS_CAPACITY", capacity: totalCapacity };
  }

  const exclusiveWing = wingsWithCapacity.find(
    (entry) => entry.wing.sharing_policy === "exclusive" && entry.maxAssignable >= params.petCount,
  );
  if (exclusiveWing) {
    return {
      status: "success",
      assignments: [{ wing: exclusiveWing.wing, petCount: params.petCount }],
    };
  }

  const singleWing = wingsWithCapacity.find((entry) => entry.maxAssignable >= params.petCount);
  if (singleWing) {
    return {
      status: "success",
      assignments: [{ wing: singleWing.wing, petCount: params.petCount }],
    };
  }

  const allocations: Array<{ wing: WingAvailabilityPayload; petCount: number }> = [];
  let remaining = params.petCount;

  for (const entry of wingsWithCapacity) {
    if (remaining <= 0) break;
    const assignable = Math.min(entry.maxAssignable, remaining);
    if (assignable <= 0) continue;
    allocations.push({ wing: entry.wing, petCount: assignable });
    remaining -= assignable;
  }

  if (remaining > 0) {
    return { status: "unavailable", reason: "DATES_UNAVAILABLE" };
  }

  return { status: "success", assignments: allocations };
}

export function getAllocationValidationMessage(result: AllocationResult) {
  if (result.status !== "unavailable") return null;
  switch (result.reason) {
    case "NO_WINGS_FOR_SPECIES":
      return "Este hotel ainda não aceita esta espécie.";
    case "EXCEEDS_CAPACITY":
      return `Capacidade total para esta espécie é de ${result.capacity ?? 0} pet(s). Ajuste a quantidade.`;
    case "DATES_UNAVAILABLE":
      return "Indisponível para estas datas.";
    case "WING_SELECTION_REQUIRED":
      return "Selecione uma ala para continuar.";
    default:
      return null;
  }
}

export function deriveSpeciesOptions(wings: WingAvailabilityPayload[]) {
  const allowed = new Set<Species>();
  wings.forEach((wing) => {
    wing.allowed_species.forEach((value) => allowed.add(value));
  });
  const order: Species[] = ["dog", "cat"];
  return order.filter((item) => allowed.has(item));
}

export function buildNightRange(checkIn: string, checkOut: string) {
  const start = parseISO(checkIn);
  const end = addDays(parseISO(checkOut), -1);
  if (end < start) return [];
  return eachDayOfInterval({ start, end }).map((date) => format(date, "yyyy-MM-dd"));
}

export function addDaysISO(dateIso: string, amount: number) {
  return format(addDays(parseISO(dateIso), amount), "yyyy-MM-dd");
}

function sortWingsByPriority(a: WingAvailabilityPayload, b: WingAvailabilityPayload) {
  const priority: Record<WingSharingPolicy, number> = {
    exclusive: 0,
    same_owner: 1,
    mixed: 2,
  };
  if (priority[a.sharing_policy] !== priority[b.sharing_policy]) {
    return priority[a.sharing_policy] - priority[b.sharing_policy];
  }
  return b.max_pets - a.max_pets;
}

function getMaxAssignablePets(wing: WingAvailabilityPayload, nights: string[]) {
  // ⚡ Bolt: Replace O(N*M) nested loop find() with O(N+M) Map lookup
  const availabilityMap = new Map<string, WingAvailabilityDay>();
  for (let i = 0; i < wing.availability.length; i++) {
    const item = wing.availability[i];
    availabilityMap.set(item.date, item);
  }

  // For simplified mode: only check for blocked periods, no capacity limits
  if (!wing.capacity_control) {
    for (const date of nights) {
      const day = availabilityMap.get(date);
      if (day?.status === "blocked") {
        return 0; // Blocked period
      }
    }
    return Number.MAX_SAFE_INTEGER; // Unlimited capacity
  }

  // Managed mode: check availability and capacity limits
  let max = wing.max_pets;
  for (const date of nights) {
    const day = availabilityMap.get(date);
    if (!day) continue;
    if (day.status === "blocked") {
      return 0;
    }
    if (day.remainingPets !== null) {
      max = Math.min(max, day.remainingPets);
    }
  }

  const reservationLimit = wing.max_pets_per_reservation ?? wing.max_pets;
  return Math.max(0, Math.min(max, reservationLimit, wing.max_pets));
}
