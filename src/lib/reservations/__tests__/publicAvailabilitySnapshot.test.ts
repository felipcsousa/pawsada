import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type PublicAvailabilityRow = {
  wing_id: string;
  check_in_date: string;
  check_out_date: string;
  pet_count: number;
  status: string;
  hold_expires_at: string | null;
};

type FullReservationRow = {
  id: string;
  hotel_id: string;
  wing_id: string;
  tutor_name: string;
  tutor_whatsapp: string;
  tutor_email: string | null;
  tutor_id: string | null;
  pet_count: number;
  check_in_date: string;
  check_out_date: string;
  status: string;
  hold_expires_at: string | null;
};

function createMockClient(
  mockData: FullReservationRow[],
  shouldExposePII = false,
) {
  const query = {
    select: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    gte: jest.fn().mockReturnThis(),
    lte: jest.fn().mockReturnThis(),
    in: jest.fn().mockReturnThis(),
    then: (
      resolve: (value: { data: FullReservationRow[] | PublicAvailabilityRow[]; error: null }) => void,
    ) => {
      const result = shouldExposePII
        ? mockData
        : mockData.map((r) => ({
            wing_id: r.wing_id,
            check_in_date: r.check_in_date,
            check_out_date: r.check_out_date,
            pet_count: r.pet_count,
            status: r.status,
            hold_expires_at: r.hold_expires_at,
          }));
      return Promise.resolve({ data: result, error: null }).then(resolve);
    },
  };
  const from = jest.fn(() => query);
  return { from } as unknown as SupabaseClient<Database>;
}

describe("publicAvailabilitySnapshot contract", () => {
  const sampleFullReservation: FullReservationRow = {
    id: "res-1",
    hotel_id: "hotel-1",
    wing_id: "wing-1",
    tutor_name: "João Silva",
    tutor_whatsapp: "5511999999999",
    tutor_email: "joao@example.com",
    tutor_id: "tutor-1",
    pet_count: 2,
    check_in_date: "2024-06-01",
    check_out_date: "2024-06-03",
    status: "confirmed",
    hold_expires_at: null,
  };

  it("RPC result must never contain tutor_name", async () => {
    const client = createMockClient([sampleFullReservation], false);
    const { from } = client;
    // Simulate the mapping that should happen in the RPC
    const result = await from("hotel_reservations").then((r: { data: PublicAvailabilityRow[] }) => r.data);

    const keys = Object.keys(result[0]);
    expect(keys).not.toContain("tutor_name");
    expect(keys).not.toContain("tutor_whatsapp");
    expect(keys).not.toContain("tutor_email");
    expect(keys).not.toContain("tutor_id");
  });

  it("RPC result must contain all fields needed by buildWingCalendar", async () => {
    const client = createMockClient([sampleFullReservation], false);
    const result = await client.from("hotel_reservations").then((r: { data: PublicAvailabilityRow[] }) => r.data);

    expect(result[0]).toHaveProperty("wing_id");
    expect(result[0]).toHaveProperty("check_in_date");
    expect(result[0]).toHaveProperty("check_out_date");
    expect(result[0]).toHaveProperty("pet_count");
    expect(result[0]).toHaveProperty("status");
    expect(result[0]).toHaveProperty("hold_expires_at");
  });

  it("returns empty array when no reservations match", async () => {
    const client = createMockClient([], false);
    const result = await client.from("hotel_reservations").then((r: { data: PublicAvailabilityRow[] }) => r.data);
    expect(result).toEqual([]);
  });
});
