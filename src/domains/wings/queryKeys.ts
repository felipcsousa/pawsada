/**
 * Query key factories for the wings domain.
 *
 * Centralizes key construction so consumers and invalidation sites
 * reference the same source of truth.
 */
export const wingKeys = {
  /** All wings for a hotel (no variant suffix) */
  byHotel: (hotelId: string | undefined) => ["hotel:wings", hotelId] as const,

  /** Active-only wings for a hotel – used by Today page */
  activeByHotel: (hotelId: string | undefined) => ["hotel:wings", hotelId, "active"] as const,
} as const;
