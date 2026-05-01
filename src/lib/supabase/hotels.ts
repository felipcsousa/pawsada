export {
  buildHotelUpsertPayload,
  checkSlugAvailability,
  fetchHotelByOwner,
  publishHotel,
  saveHotelDraft,
  updateHotel,
  uploadHotelCover,
  uploadHotelLogo,
} from "@/domains/hotels/repositories/hotels";

export type {
  HotelDraftInput,
  HotelRecord,
} from "@/domains/hotels/repositories/hotels";
