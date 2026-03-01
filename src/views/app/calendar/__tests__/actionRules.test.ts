import type { ReservationRecord } from "@/lib/supabase/reservations";
import type { ReservationAction } from "@/views/app/reservations/types";
import { STATUS_ACTIONS } from "@/views/app/reservations/constants";
import { getCalendarQuickAction, CalendarQuickAction } from "../actionRules";

describe("getCalendarQuickAction", () => {
  const mockReservation = (overrides: Partial<ReservationRecord> = {}): ReservationRecord =>
    ({
      id: "res-123",
      hotel_id: "hotel-123",
      status: "confirmed",
      stay_status: "not_arrived",
      check_in_date: "2026-03-01",
      check_out_date: "2026-03-05",
      tutor_name: "John Doe",
      tutor_whatsapp: "+5511999999999",
      pet_count: 1,
      pet_details: [],
      created_at: "2026-02-20T00:00:00Z",
      updated_at: "2026-02-20T00:00:00Z",
      ...overrides,
    }) as ReservationRecord;

  const today = "2026-03-01";

  it("returns check_in action for confirmed + not_arrived", () => {
    const reservation = mockReservation({ status: "confirmed", stay_status: "not_arrived" });
    const result = getCalendarQuickAction(reservation, today);

    expect(result).toEqual({
      kind: "stay",
      label: "Fazer check-in",
      stayAction: "check_in",
    });
  });

  it("returns check_out action for confirmed + checked_in", () => {
    const reservation = mockReservation({ status: "confirmed", stay_status: "checked_in" });
    const result = getCalendarQuickAction(reservation, today);

    expect(result).toEqual({
      kind: "stay",
      label: "Fazer check-out",
      stayAction: "check_out",
    });
  });

  it("returns status action for pending_owner_confirmation", () => {
    const reservation = mockReservation({ status: "pending_owner_confirmation", stay_status: null });
    const result = getCalendarQuickAction(reservation, today);

    expect(result).not.toBeNull();
    expect(result?.kind).toBe("status");
    expect(result?.label).toBe("Marcar contato");
    expect(result?.statusAction).toBe(STATUS_ACTIONS.pending_owner_confirmation?.[0]);
  });

  it("returns status action for owner_contacted", () => {
    const reservation = mockReservation({ status: "owner_contacted", stay_status: null });
    const result = getCalendarQuickAction(reservation, today);

    expect(result).not.toBeNull();
    expect(result?.kind).toBe("status");
    expect(result?.label).toBe("Confirmar reserva");
    expect(result?.statusAction).toBe(STATUS_ACTIONS.owner_contacted?.[0]);
  });

  it("returns null for declined status", () => {
    const reservation = mockReservation({ status: "declined", stay_status: null });
    const result = getCalendarQuickAction(reservation, today);

    expect(result).toBeNull();
  });

  it("returns null for cancelled status", () => {
    const reservation = mockReservation({ status: "cancelled", stay_status: null });
    const result = getCalendarQuickAction(reservation, today);

    expect(result).toBeNull();
  });

  it("returns null for checked_out status", () => {
    const reservation = mockReservation({ status: "confirmed", stay_status: "checked_out" });
    const result = getCalendarQuickAction(reservation, today);

    expect(result).toBeNull();
  });

  it("returns null for no_show status", () => {
    const reservation = mockReservation({ status: "confirmed", stay_status: "no_show" });
    const result = getCalendarQuickAction(reservation, today);

    expect(result).toBeNull();
  });

});
