export {
  PUBLIC_PAGE_REVALIDATE_SECONDS,
  fetchPublishedHotelBySlug,
  fetchPublicAvailabilityReservations,
  fetchPublicHotelWings,
  getPublicHotelPageData,
  type PublicAvailabilityRow,
  type PublicHotelPageData,
  type PublicHotelRecord,
} from "@/domains/public-page/publicPage";

export { submitReservationRequest } from "@/../app/hotel/[slug]/actions";
