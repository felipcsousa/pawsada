export {
  type HotelDraftInput,
  type HotelRecord,
  buildHotelUpsertPayload,
  checkSlugAvailability,
  fetchHotelByOwner,
  publishHotel,
  saveHotelDraft,
  updateHotel,
  uploadHotelCover,
  uploadHotelLogo,
} from "@/domains/hotels/repositories/hotels";

export { hotelKeys } from "@/domains/hotels/queryKeys";
