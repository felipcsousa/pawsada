import { fireEvent, render, screen } from "@testing-library/react";
import { CompactReservationCard } from "../CompactReservationCard";
import { ReservationTable } from "../ReservationTable";
import type { ReservationRecord } from "@/domains/reservations";

const reservation = {
  id: "res-1",
  hotel_id: "hotel-1",
  wing_id: null,
  allocation_group_id: null,
  status: "confirmed",
  source: "internal",
  stay_status: "not_arrived",
  check_in_date: "2026-05-10",
  check_out_date: "2026-05-12",
  check_in_window_start: null,
  check_in_window_end: null,
  check_out_window_start: null,
  check_out_window_end: null,
  actual_check_in_at: null,
  actual_check_out_at: null,
  checked_in_by: null,
  checked_out_by: null,
  pet_count: 1,
  absent_pet_count: 0,
  pet_details: [{ name: "Luna" }],
  nightly_rate: null,
  total_amount: 200,
  final_total_amount: null,
  price_adjustment_reason: null,
  currency: "BRL",
  tutor_name: "Maria Silva",
  tutor_whatsapp: "11999999999",
  tutor_email: null,
  tutor_id: null,
  notes: null,
  check_in_note: null,
  check_out_note: null,
  no_show_note: null,
  hold_expires_at: null,
  alert_triggered: false,
  created_at: "2026-05-01T10:00:00Z",
  updated_at: "2026-05-01T10:00:00Z",
  last_status_note: null,
  last_status_actor: null,
  last_status_changed_at: null,
} as ReservationRecord;

describe("reservation details entrypoints", () => {
  it("opens details from the desktop table without opening WhatsApp", () => {
    const onOpenDetails = jest.fn();
    const openSpy = jest.spyOn(window, "open").mockImplementation(() => null);

    render(<ReservationTable rows={[{ reservation }]} onOpenDetails={onOpenDetails} />);

    fireEvent.click(screen.getByRole("button", { name: /Ver detalhes/i }));

    expect(onOpenDetails).toHaveBeenCalledWith(reservation);
    expect(openSpy).not.toHaveBeenCalled();

    openSpy.mockRestore();
  });

  it("shows a visible details affordance on compact reservation cards", () => {
    render(<CompactReservationCard reservation={reservation} onOpenDetails={jest.fn()} />);

    expect(screen.getByText("Ver detalhes")).toBeInTheDocument();
  });
});
