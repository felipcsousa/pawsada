import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QuickCheckinDialog } from "../QuickCheckinDialog";
import type { ReservationRecord } from "@/lib/supabase/reservations";

const baseReservation = (overrides: Partial<ReservationRecord> = {}): ReservationRecord => ({
  id: "res-1",
  hotel_id: "hotel-1",
  wing_id: null,
  allocation_group_id: null,
  status: "confirmed",
  source: "internal",
  stay_status: "not_arrived",
  check_in_date: "2025-01-10",
  check_out_date: "2025-01-11",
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
  pet_details: [{ name: "Fido" }],
  nightly_rate: null,
  total_amount: null,
  final_total_amount: null,
  price_adjustment_reason: null,
  currency: "BRL",
  tutor_name: "Bruno",
  tutor_whatsapp: "11999999999",
  tutor_email: null,
  notes: null,
  check_in_note: null,
  check_out_note: null,
  no_show_note: null,
  hold_expires_at: null,
  alert_triggered: false,
  created_at: "2025-01-09T10:00:00Z",
  updated_at: "2025-01-09T10:00:00Z",
  last_status_note: null,
  last_status_actor: null,
  last_status_changed_at: null,
  tutor_id: null,
  ...overrides,
} as ReservationRecord);

describe("QuickCheckinDialog", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2025-01-10T12:00:00Z"));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("exibe as chegadas de hoje", () => {
    render(
      <QuickCheckinDialog
        open
        onOpenChange={jest.fn()}
        reservations={[baseReservation()]}
        wings={[]}
        isLoading={false}
        onSelectReservation={jest.fn()}
      />,
    );

    expect(screen.getByText("Bruno")).toBeInTheDocument();
    expect(screen.getByText(/Chegadas de hoje/i)).toBeInTheDocument();
  });

  it("permite buscar e selecionar uma reserva", async () => {
    const user = userEvent.setup();
    const onSelectReservation = jest.fn();
    const reservation = baseReservation({ id: "res-2", check_in_date: "2025-01-11" });

    render(
      <QuickCheckinDialog
        open
        onOpenChange={jest.fn()}
        reservations={[reservation]}
        wings={[]}
        isLoading={false}
        onSelectReservation={onSelectReservation}
      />,
    );

    await user.type(screen.getByPlaceholderText(/Nome do tutor/i), "Fido");
    await user.click(screen.getByRole("button", { name: /Fazer check-in/i }));

    expect(onSelectReservation).toHaveBeenCalledWith(
      expect.objectContaining({ id: "res-2" }),
      undefined,
    );
  });
});
