import { buildMessageContext } from "@/lib/messages/context";
import type { ReservationRecord } from "@/lib/supabase/reservations";
import type { HotelRecord } from "@/lib/supabase/hotels";

const baseReservation = (overrides: Partial<ReservationRecord> = {}): ReservationRecord => ({
  id: "res-12345678",
  hotel_id: "hotel-1",
  wing_id: null,
  allocation_group_id: null,
  status: "pending_owner_confirmation",
  stay_status: "not_arrived",
  source: "public_form",
  check_in_date: "2025-05-10",
  check_out_date: "2025-05-12",
  check_in_window_start: null,
  check_in_window_end: null,
  check_out_window_start: null,
  check_out_window_end: null,
  pet_count: 2,
  pet_details: [{ name: "Luna" }, { name: "Rex" }],
  nightly_rate: null,
  total_amount: 400,
  tutor_name: "Camila",
  tutor_whatsapp: "11999990000",
  tutor_email: null,
  notes: null,
  hold_expires_at: null,
  tutor_id: null,
  created_at: "2025-05-01T10:00:00Z",
  updated_at: "2025-05-01T10:00:00Z",
  actual_check_in_at: null,
  actual_check_out_at: null,
  checked_in_by: null,
  checked_out_by: null,
  check_in_note: null,
  check_out_note: null,
  no_show_note: null,
  final_total_amount: null,
  absent_pet_count: null,
  ...overrides,
});

describe("buildMessageContext", () => {
  it("Given a reservation and hotel when building context then includes formatted fields", () => {
    const reservation = baseReservation();
    const hotel = {
      name: "Pawsada Central",
      check_in_time: "14:00",
      check_out_time: "12:00",
    } as HotelRecord;

    const context = buildMessageContext({ reservation, hotel });

    expect(context.tutor_name).toBe("Camila");
    expect(context.hotel_name).toBe("Pawsada Central");
    expect(context.pet_count).toBe("2 pets");
    expect(context.pets_summary).toContain("Luna");
    expect(context.check_in_time).toBe("14:00");
    expect(context.check_out_time).toBe("12:00");
  });
});
