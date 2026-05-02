const mockMaybeSingle = jest.fn();
const mockHotelEq = jest.fn();
const mockHotelSelect = jest.fn();

const mockWingsOrder = jest.fn();
const mockWingsEqActive = jest.fn();
const mockWingsEqHotel = jest.fn();
const mockWingsSelect = jest.fn();

const mockRpc = jest.fn();
const mockFrom = jest.fn();

jest.mock("next/cache", () => ({
  unstable_cache: (fn: unknown) => fn,
}));

jest.mock("@/integrations/supabase/serverClient", () => ({
  getSupabaseStaticClient: () => ({
    from: mockFrom,
    rpc: mockRpc,
  }),
}));

const mockBuildAvailabilityPayloads = jest.fn();

jest.mock("@/domains/reservations", () => ({
  buildAvailabilityPayloads: (...args: unknown[]) => mockBuildAvailabilityPayloads(...args),
}));

import {
  fetchPublishedHotelBySlug,
  fetchPublicAvailabilityReservations,
  fetchPublicHotelWings,
  getPublicHotelPageData,
} from "@/domains/public-page/publicPage";

function setupHotelQuery(result: unknown) {
  mockMaybeSingle.mockResolvedValue(result);
  mockHotelEq.mockReturnValue({ eq: mockHotelEq, maybeSingle: mockMaybeSingle });
  mockHotelSelect.mockReturnValue({ eq: mockHotelEq });
}

function setupWingsQuery(result: unknown) {
  mockWingsOrder.mockResolvedValue(result);
  mockWingsEqActive.mockReturnValue({ order: mockWingsOrder });
  mockWingsEqHotel.mockReturnValue({ eq: mockWingsEqActive });
  mockWingsSelect.mockReturnValue({ eq: mockWingsEqHotel });
}

describe("public page repository", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setupHotelQuery({ data: null, error: null });
    setupWingsQuery({ data: [], error: null });
    mockRpc.mockResolvedValue({ data: [], error: null });
    mockFrom.mockImplementation((table: string) => {
      if (table === "hotels") return { select: mockHotelSelect };
      if (table === "hotel_wings") return { select: mockWingsSelect };
      throw new Error(`Unexpected table ${table}`);
    });
  });

  it("returns null when a published hotel slug is not found", async () => {
    setupHotelQuery({ data: null, error: { code: "PGRST116" } });

    await expect(fetchPublishedHotelBySlug("hotel-test")).resolves.toBeNull();

    expect(mockFrom).toHaveBeenCalledWith("hotels");
    expect(mockHotelSelect).toHaveBeenCalledWith("*");
    expect(mockHotelEq).toHaveBeenCalledWith("slug", "hotel-test");
    expect(mockHotelEq).toHaveBeenCalledWith("is_published", true);
  });

  it("loads only active public wings ordered by capacity", async () => {
    const wings = [{ id: "wing-1", hotel_id: "hotel-1", max_pets: 4 }];
    setupWingsQuery({ data: wings, error: null });

    await expect(fetchPublicHotelWings("hotel-1")).resolves.toBe(wings);

    expect(mockFrom).toHaveBeenCalledWith("hotel_wings");
    expect(mockWingsEqHotel).toHaveBeenCalledWith("hotel_id", "hotel-1");
    expect(mockWingsEqActive).toHaveBeenCalledWith("is_active", true);
    expect(mockWingsOrder).toHaveBeenCalledWith("max_pets", { ascending: false });
  });

  it("loads availability reservations through the public availability RPC", async () => {
    const rows = [{ wing_id: "wing-1", check_in_date: "2026-05-01", check_out_date: "2026-05-03" }];
    mockRpc.mockResolvedValue({ data: rows, error: null });

    await expect(fetchPublicAvailabilityReservations("hotel-1", "2026-05-01", "2026-06-01")).resolves.toBe(rows);

    expect(mockRpc).toHaveBeenCalledWith("get_hotel_availability", {
      p_hotel_id: "hotel-1",
      p_start_date: "2026-05-01",
      p_end_date: "2026-06-01",
    });
  });

  it("builds page data with availability payloads and the default alert threshold", async () => {
    const hotel = { id: "hotel-1", slug: "hotel-test", capacity_alert_threshold: null };
    const wings = [{ id: "wing-1", hotel_id: "hotel-1", max_pets: 4 }];
    const reservations = [{ wing_id: "wing-1", pet_count: 1 }];
    const wingsWithAvailability = [{ ...wings[0], availability: [] }];

    setupHotelQuery({ data: hotel, error: null });
    setupWingsQuery({ data: wings, error: null });
    mockRpc.mockResolvedValue({ data: reservations, error: null });
    mockBuildAvailabilityPayloads.mockReturnValue(wingsWithAvailability);

    await expect(getPublicHotelPageData("hotel-test", "2026-05-01", "2026-06-01")).resolves.toEqual({
      hotel,
      wings,
      reservations,
      wingsWithAvailability,
    });

    expect(mockBuildAvailabilityPayloads).toHaveBeenCalledWith({
      wings,
      reservations,
      startDate: "2026-05-01",
      endDate: "2026-06-01",
      alertThreshold: 80,
    });
  });
});
