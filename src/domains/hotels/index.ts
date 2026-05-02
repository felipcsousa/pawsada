export {
  type HotelRecord,
  checkSlugAvailability,
  fetchHotelByOwner,
  publishHotel,
  saveHotelDraft,
  updateHotel,
  uploadHotelCover,
  uploadHotelLogo,
} from "@/domains/hotels/repositories/hotels";

export {
  type HotelDraftInput,
  buildHotelUpsertPayload,
} from "@/domains/hotels/payloads";

export { hotelKeys } from "@/domains/hotels/queryKeys";
