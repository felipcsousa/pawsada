import { addDays, eachDayOfInterval, isWithinInterval, parseISO } from "date-fns";
import type { Database } from "@/integrations/supabase/types";
import type { ReservationRecord } from "@/lib/supabase/reservations";
import type {
  BlockedPeriodRecord,
  PricingTierRecord,
  SpecialRateRecord,
  WingRecord,
  WingWithRelations,
} from "@/lib/supabase/wings";

export type CapacityStatus = "available" | "limited" | "full" | "blocked";

export type WingAvailabilityDay = {
  date: string;
  reservedPets: number;
  hardReservedPets: number;
  softReservedPets: number;
  remainingPets: number | null; // null = unlimited (simplified mode)
  occupancyPercent: number;
  status: CapacityStatus;
  blockedReason?: string | null;
};

export type StayQuote = {
  totalNights: number;
  totalAmount: number;
  nightlyAverage: number;
  breakdown: Array<{
    date: string;
    nightlyRate: number;
    strategy: string;
    label?: string | null;
  }>;
};

type BuildCalendarInput = {
  wing: WingRecord;
  reservations: ReservationRecord[];
  blockedPeriods: BlockedPeriodRecord[];
  startDate: string;
  endDate: string;
  alertThreshold: number;
};

export function buildWingCalendar({
  wing,
  reservations,
  blockedPeriods,
  startDate,
  endDate,
  alertThreshold,
}: BuildCalendarInput): WingAvailabilityDay[] {
  const intervalDates = eachDayInclusive(startDate, endDate);
  const now = new Date();
  const exclusiveUse = wing.sharing_policy !== "mixed";

  // Simplified mode: skip occupancy calculations, only check blocked periods
  if (!wing.capacity_control) {
    return intervalDates.map((date) => {
      const blocked = blockedPeriods.find((period) => isDateWithinPeriod(date, period.start_date, period.end_date));
      return {
        date,
        reservedPets: 0,
        hardReservedPets: 0,
        softReservedPets: 0,
        remainingPets: blocked ? 0 : null, // null = unlimited (JSON-serializable)
        occupancyPercent: 0,
        status: blocked ? "blocked" : "available",
        blockedReason: blocked?.reason ?? null,
      } as WingAvailabilityDay;
    });
  }

  // PERF-02: Pre-filter reservations by wing to avoid O(wings × all_reservations) complexity
  const wingReservations = reservations.filter((r) => r.wing_id === wing.id);

  return intervalDates.map((date) => {
    let hardReserved = 0;
    let softReserved = 0;
    let hasExclusiveOccupancy = false;

    wingReservations.forEach((reservation) => {
      if (!isSameWingReservationOnDate(reservation, wing.id, date)) return;
      if (reservation.status === "confirmed" || reservation.status === "owner_contacted") {
        hardReserved += reservation.pet_count;
        if (exclusiveUse) {
          hasExclusiveOccupancy = true;
        }
        return;
      }

      if (reservation.status === "pending_owner_confirmation") {
        const holdExpiresAt = reservation.hold_expires_at ? parseISO(reservation.hold_expires_at) : null;
        const holdActive = holdExpiresAt ? holdExpiresAt.getTime() > now.getTime() : true;
        if (holdActive) {
          softReserved += reservation.pet_count;
          if (exclusiveUse) {
            hasExclusiveOccupancy = true;
          }
        }
      }
    });

    const blocked = blockedPeriods.find((period) => isDateWithinPeriod(date, period.start_date, period.end_date));
    const exclusiveLock = exclusiveUse && hasExclusiveOccupancy;
    const remaining = blocked || exclusiveLock ? 0 : Math.max(0, wing.max_pets - hardReserved);
    const totalReserved = hardReserved + softReserved;
    const occupancyPercent = exclusiveUse
      ? exclusiveLock
        ? 100
        : 0
      : wing.max_pets === 0
        ? 0
        : Math.min(100, (totalReserved / wing.max_pets) * 100);

    let status: CapacityStatus = "available";
    if (blocked) {
      status = "blocked";
    } else if (exclusiveLock) {
      status = hardReserved > 0 ? "full" : "limited";
    } else if (remaining === 0 && hardReserved >= wing.max_pets) {
      status = "full";
    } else if (occupancyPercent >= alertThreshold || (remaining === 0 && softReserved > 0)) {
      status = "limited";
    }

    return {
      date,
      reservedPets: totalReserved,
      hardReservedPets: hardReserved,
      softReservedPets: softReserved,
      remainingPets: blocked ? 0 : remaining,
      occupancyPercent,
      status,
      blockedReason: blocked?.reason ?? null,
    };
  });
}

export function calculateStayQuote(params: {
  wing: WingRecord;
  petCount: number;
  checkInDate: string;
  checkOutDate: string;
  pricingTiers?: PricingTierRecord[];
  specialRates?: SpecialRateRecord[];
}): StayQuote | null {
  // Simplified mode: skip max_pets validation, only validate positive pet count
  if (params.petCount <= 0) {
    return null;
  }

  // Only validate max_pets in managed mode
  if (params.wing.capacity_control && params.petCount > params.wing.max_pets) {
    return null;
  }

  const nights = eachNight(params.checkInDate, params.checkOutDate);
  if (!nights.length) {
    return null;
  }

  const breakdown = nights.map((date) => {
    const rate = resolveNightlyRate({
      wing: params.wing,
      petCount: params.petCount,
      pricingTiers: params.pricingTiers ?? [],
      specialRate: findSpecialRate(params.specialRates ?? [], date),
    });

    return {
      date,
      nightlyRate: rate.amount,
      strategy: rate.strategy,
      label: rate.label,
    };
  });

  const totalAmount = breakdown.reduce((sum, day) => sum + day.nightlyRate, 0);
  const nightlyAverage = totalAmount / breakdown.length;

  return {
    totalNights: breakdown.length,
    totalAmount,
    nightlyAverage,
    breakdown,
  };
}

export function wingSupportsRequest(params: {
  wing: WingRecord;
  species: Database["public"]["Enums"]["pet_species"][];
  petCount: number;
}) {
  // Species validation always applies
  const acceptsSpecies = params.species.every((species) =>
    params.wing.allowed_species.includes(species),
  );

  if (!acceptsSpecies) return false;

  // Simplified mode: skip capacity checks
  if (!params.wing.capacity_control) {
    return true;
  }

  // Managed mode: validate capacity limits
  if (params.petCount > params.wing.max_pets) return false;
  if (
    params.wing.max_pets_per_reservation &&
    params.petCount > params.wing.max_pets_per_reservation
  ) {
    return false;
  }
  return true;
}

export function findBestWingForRequest(params: {
  wings: WingWithRelations[];
  species: Database["public"]["Enums"]["pet_species"][];
  petCount: number;
}) {
  return (
    params.wings.find((wing) => wingSupportsRequest({ wing, species: params.species, petCount: params.petCount })) ??
    null
  );
}

function resolveNightlyRate(input: {
  wing: WingRecord;
  petCount: number;
  pricingTiers: PricingTierRecord[];
  specialRate?: SpecialRateRecord;
}): { amount: number; strategy: string; label?: string | null } {
  const pricingStrategy = input.specialRate?.pricing_strategy ?? input.wing.pricing_strategy;

  if (pricingStrategy === "tiered" && input.pricingTiers.length) {
    const tier = input.pricingTiers.find((current) => {
      return input.petCount >= (current.min_pets ?? 1) && input.petCount <= current.max_pets;
    });

    if (tier) {
      const amount = tier.total_price ?? (tier.price_per_pet ?? input.wing.price_per_pet) * input.petCount;
      return { amount, strategy: "tiered", label: null };
    }
  }

  if (pricingStrategy === "base_plus_pet") {
    const base = input.specialRate?.base_daily_rate ?? input.wing.base_daily_rate;
    const addRate = input.specialRate?.additional_pet_rate ?? input.wing.additional_pet_rate ?? 0;
    const amount = base + Math.max(0, input.petCount - 1) * addRate;
    return { amount, strategy: "base_plus_pet", label: input.specialRate?.label };
  }

  const perPet = input.specialRate?.price_per_pet ?? input.wing.price_per_pet;
  return {
    amount: perPet * input.petCount,
    strategy: "per_pet",
    label: input.specialRate?.label ?? null,
  };
}

function findSpecialRate(rates: SpecialRateRecord[], isoDate: string) {
  return rates.find((rate) => isDateWithinPeriod(isoDate, rate.start_date, rate.end_date));
}

function isSameWingReservationOnDate(reservation: ReservationRecord, wingId: string, isoDate: string) {
  if (reservation.wing_id !== wingId) return false;
  return isDateWithinPeriod(isoDate, reservation.check_in_date, reservation.check_out_date, false);
}

function isDateWithinPeriod(dateIso: string, startIso: string, endIso: string, inclusiveEnd = true) {
  const start = parseISO(startIso);
  const end = inclusiveEnd ? parseISO(endIso) : addDays(parseISO(endIso), -1);

  if (start > end) return false;

  return isWithinInterval(parseISO(dateIso), {
    start,
    end,
  });
}

function eachDayInclusive(startIso: string, endIso: string) {
  const start = parseISO(startIso);
  const end = parseISO(endIso);
  const roundedEnd = end < start ? start : end;

  return eachDayOfInterval({ start, end: roundedEnd }).map((date) => toISODate(date));
}

function eachNight(checkInIso: string, checkOutIso: string) {
  const checkIn = parseISO(checkInIso);
  const checkOut = parseISO(checkOutIso);
  if (checkOut <= checkIn) return [];

  const lastNight = addDays(checkOut, -1);

  return eachDayOfInterval({ start: checkIn, end: lastNight }).map((date) => toISODate(date));
}

function toISODate(date: Date) {
  return date.toISOString().slice(0, 10);
}
