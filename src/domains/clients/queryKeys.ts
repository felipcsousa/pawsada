export const clientKeys = {
  byHotelAndSearch: (
    hotelId: string | undefined,
    search: string,
  ) => ["hotel:clients", hotelId, search] as const,

  allByHotel: () => ["hotel:clients"] as const,

  reservationsByTutor: (
    hotelId: string,
    clientId: string,
  ) => ["client:reservations", hotelId, clientId] as const,
} as const;
