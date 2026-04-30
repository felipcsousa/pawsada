/**
 * Query key factories for the hotels domain.
 *
 * Centralizes key construction so consumers and invalidation sites
 * reference the same source of truth.
 */
export const hotelKeys = {
  /** Exact key – used for the "hotel by owner" query */
  byOwner: (ownerId: string | undefined) => ["hotel:owner", ownerId] as const,
} as const;
