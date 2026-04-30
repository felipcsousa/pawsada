import { addDays, eachDayOfInterval, parseISO } from "date-fns";
import type { Database } from "@/integrations/supabase/types";
import type {
  BlockedPeriodRecord,
  PricingTierRecord,
  SpecialRateRecord,
  WingRecord,
} from "@/lib/supabase/wings";

/**
 * Narrow reservation shape for availability building.
 * Only the fields actually read by the capacity engine are required.
 */
export type AvailabilityReservation = {
  wing_id: string | null;
  check_in_date: string;
  check_out_date: string;
  pet_count: number;
  status: string;
  hold_expires_at: string | null;
};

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

export type CapacityContext = {
  intervalDates: string[];
  dateToIndex: Map<string, number>;
  startDate: string;
  endDate: string;
};

export function createCapacityContext(startDate: string, endDate: string): CapacityContext {
  const intervalDates = eachDayInclusive(startDate, endDate);
  const dateToIndex = new Map<string, number>();
  intervalDates.forEach((d, i) => dateToIndex.set(d, i));
  return { intervalDates, dateToIndex, startDate, endDate };
}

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
  reservations: AvailabilityReservation[];
  blockedPeriods: BlockedPeriodRecord[];
  startDate: string;
  endDate: string;
  alertThreshold: number;
  context?: CapacityContext;
};

export function buildWingCalendar({
  wing,
  reservations,
  blockedPeriods,
  startDate,
  endDate,
  alertThreshold,
  context,
}: BuildCalendarInput): WingAvailabilityDay[] {
  let intervalDates: string[];
  let dateToIndex: Map<string, number>;

  if (context && context.startDate === startDate && context.endDate === endDate) {
    intervalDates = context.intervalDates;
    dateToIndex = context.dateToIndex;
  } else {
    intervalDates = eachDayInclusive(startDate, endDate);
    dateToIndex = new Map<string, number>();
    intervalDates.forEach((d, i) => dateToIndex.set(d, i));
  }

  const now = new Date();
  const exclusiveUse = wing.sharing_policy !== "mixed";

  // Simplified mode: skip occupancy calculations, only check blocked periods
  if (!wing.capacity_control) {
    // PERF-04: Use "painting" algorithm for simplified mode to reduce O(Days * BlockedPeriods) to O(Days + BlockedPeriods)
    const blockedDays = new Array(intervalDates.length);
    blockedPeriods.forEach((period) => {
      if (period.start_date > endDate || period.end_date < startDate) return;

      let startIdx = 0;
      if (period.start_date >= startDate) {
        const idx = dateToIndex.get(period.start_date);
        if (idx !== undefined) startIdx = idx;
      }

      let endIdx = intervalDates.length;
      if (period.end_date <= endDate) {
        const idx = dateToIndex.get(period.end_date);
        if (idx !== undefined) endIdx = idx + 1;
      }

      for (let i = startIdx; i < endIdx; i++) {
        if (!blockedDays[i]) {
          blockedDays[i] = period;
        }
      }
    });

    return intervalDates.map((date, i) => {
      const blocked = blockedDays[i];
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

  // PERF-03: Use "painting" algorithm to reduce complexity from O(Days * Reservations) to O(Reservations * AvgLen + Days)

  // Initialize stats aligned with intervalDates
  const stats = new Array(intervalDates.length);
  for (let i = 0; i < intervalDates.length; i++) {
    stats[i] = { hard: 0, soft: 0, exclusive: false, blocked: false, blockedReason: null as string | null };
  }

  // 1. Paint Blocked Periods
  blockedPeriods.forEach((period) => {
    // Optimization: Skip if completely outside range
    if (period.start_date > endDate) return;
    if (period.end_date < startDate) return;

    let startIdx = 0;
    if (period.start_date >= startDate) {
      const idx = dateToIndex.get(period.start_date);
      // Safety check: if dateToIndex doesn't have it but check above passed, default to 0 is wrong if > start
      // But intervalDates covers [startDate, endDate] inclusive.
      if (idx !== undefined) startIdx = idx;
    }

    let endIdx = intervalDates.length; // Exclusive for loop
    if (period.end_date <= endDate) {
      const idx = dateToIndex.get(period.end_date);
      if (idx !== undefined) {
        endIdx = idx + 1; // Inclusive end date -> index + 1 for loop limit
      }
    }

    for (let i = startIdx; i < endIdx; i++) {
      stats[i].blocked = true;
      if (!stats[i].blockedReason) {
        stats[i].blockedReason = period.reason ?? null;
      }
    }
  });

  // 2. Paint Reservations
  wingReservations.forEach((reservation) => {
    if (reservation.check_in_date >= reservation.check_out_date) return;
    if (reservation.check_out_date <= startDate) return; // Ends before start (exclusive check_out)
    if (reservation.check_in_date > endDate) return; // Starts after end

    // Determine reservation type
    let isHard = false;
    let isSoft = false;

    if (reservation.status === "confirmed" || reservation.status === "owner_contacted") {
      isHard = true;
    } else if (reservation.status === "pending_owner_confirmation") {
      const holdExpiresAt = reservation.hold_expires_at ? parseISO(reservation.hold_expires_at) : null;
      const holdActive = holdExpiresAt ? holdExpiresAt.getTime() > now.getTime() : true;
      if (holdActive) {
        isSoft = true;
      }
    }

    if (!isHard && !isSoft) return;

    // Calculate overlap indices
    let startIdx = 0;
    let endIdx = intervalDates.length;

    if (reservation.check_in_date >= startDate) {
      const idx = dateToIndex.get(reservation.check_in_date);
      if (idx !== undefined) startIdx = idx;
    }

    if (reservation.check_out_date <= endDate) {
      const idx = dateToIndex.get(reservation.check_out_date);
      if (idx !== undefined) {
        endIdx = idx; // Loop < endIdx, so this excludes idx. Correct for check-out.
      }
    } else {
      // Ends after endDate -> endIdx = length
    }

    for (let i = startIdx; i < endIdx; i++) {
      if (isHard) {
        stats[i].hard += reservation.pet_count;
        if (exclusiveUse) stats[i].exclusive = true;
      }
      if (isSoft) {
        stats[i].soft += reservation.pet_count;
        if (exclusiveUse) stats[i].exclusive = true;
      }
    }
  });

  // 3. Map to Result
  return intervalDates.map((date, i) => {
    const s = stats[i];
    const hardReserved = s.hard;
    const softReserved = s.soft;
    const hasExclusiveOccupancy = s.exclusive;
    const blocked = s.blocked;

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
      blockedReason: s.blockedReason,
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

function isDateWithinPeriod(dateIso: string, startIso: string, endIso: string, inclusiveEnd = true) {
  if (startIso > endIso) return false;

  if (inclusiveEnd) {
    return dateIso >= startIso && dateIso <= endIso;
  }
  return dateIso >= startIso && dateIso < endIso;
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
