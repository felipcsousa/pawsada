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
} from "@/lib/supabase/hotels";

export { hotelKeys } from "@/domains/hotels/queryKeys";
