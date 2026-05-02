export {
  checkSlugAvailability,
  fetchHotelByOwner,
  publishHotel,
  saveHotelDraft,
  updateHotel,
  uploadHotelCover,
  uploadHotelLogo,
} from "@/domains/hotels/repositories/hotels";

export {
  buildHotelUpsertPayload,
  type HotelDraftInput,
} from "@/domains/hotels/payloads";

export type {
  HotelRecord,
} from "@/domains/hotels/repositories/hotels";
