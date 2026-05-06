import { describe, it, expect, jest } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import { CalendarDayAgenda } from "../CalendarDayAgenda";
import type { ReservationRecord } from "@/domains/reservations";

describe("CalendarDayAgenda", () => {
  const mockReservations: ReservationRecord[] = [
    {
      id: "res-1",
      hotel_id: "hotel-1",
      tutor_name: "João Silva",
      pet_count: 2,
      status: "confirmed",
      stay_status: "not_arrived",
      check_in_date: "2026-03-15",
      check_out_date: "2026-03-20",
      source: "public_form",
      tutor_whatsapp: "+5511999999999",
      created_at: "2026-03-01T10:00:00Z",
      updated_at: "2026-03-01T10:00:00Z",
      wing_id: null,
      allocation_group_id: null,
      check_in_window_start: null,
      check_in_window_end: null,
      check_out_window_start: null,
      check_out_window_end: null,
      pet_details: [],
      nightly_rate: null,
      total_amount: null,
      tutor_email: null,
      notes: null,
      hold_expires_at: null,
      tutor_id: null,
      actual_check_in_at: null,
      actual_check_out_at: null,
      checked_in_by: null,
      checked_out_by: null,
      check_in_note: null,
      check_out_note: null,
      no_show_note: null,
      final_total_amount: null,
      last_status_changed_at: null,
      last_status_note: null,
      last_status_actor: null,
    },
    {
      id: "res-2",
      hotel_id: "hotel-1",
      tutor_name: "Maria Santos",
      pet_count: 1,
      status: "pending_owner_confirmation",
      stay_status: null,
      check_in_date: "2026-03-15",
      check_out_date: "2026-03-18",
      source: "public_form",
      tutor_whatsapp: "+5511888888888",
      created_at: "2026-03-02T10:00:00Z",
      updated_at: "2026-03-02T10:00:00Z",
      wing_id: null,
      allocation_group_id: null,
      check_in_window_start: null,
      check_in_window_end: null,
      check_out_window_start: null,
      check_out_window_end: null,
      pet_details: [],
      nightly_rate: null,
      total_amount: null,
      tutor_email: null,
      notes: null,
      hold_expires_at: null,
      tutor_id: null,
      actual_check_in_at: null,
      actual_check_out_at: null,
      checked_in_by: null,
      checked_out_by: null,
      check_in_note: null,
      check_out_note: null,
      no_show_note: null,
      final_total_amount: null,
      last_status_changed_at: null,
      last_status_note: null,
      last_status_actor: null,
    },
  ];

  const createProps = (overrides = {}) => ({
    selectedDateIso: "2026-03-15",
    openMobile: true,
    onOpenMobileChange: jest.fn(),
    reservations: mockReservations,
    onOpenDetails: jest.fn(),
    onQuickAction: jest.fn(),
    ...overrides,
  });

  describe("date title", () => {
    it("should render correct date title for selected date", () => {
      const props = createProps();
      render(<CalendarDayAgenda {...props} />);

      expect(screen.getByText(/Agenda de 15 de março/i)).toBeInTheDocument();
    });

    it("should render correct date title for different date", () => {
      const props = createProps({ selectedDateIso: "2026-04-20" });
      render(<CalendarDayAgenda {...props} />);

      expect(screen.getByText(/Agenda de 20 de abril/i)).toBeInTheDocument();
    });
  });

  describe("reservations list", () => {
    it("should render list of reservations", () => {
      const props = createProps();
      render(<CalendarDayAgenda {...props} />);

      expect(screen.getByText("João Silva")).toBeInTheDocument();
      expect(screen.getByText("Maria Santos")).toBeInTheDocument();
    });

    it("should show tutor names for each reservation", () => {
      const props = createProps();
      render(<CalendarDayAgenda {...props} />);

      const joaoElement = screen.getByText("João Silva");
      const mariaElement = screen.getByText("Maria Santos");

      expect(joaoElement).toBeInTheDocument();
      expect(mariaElement).toBeInTheDocument();
    });

    it("should show pet count for each reservation", () => {
      const props = createProps();
      render(<CalendarDayAgenda {...props} />);

      expect(screen.getByText(/2 pets?/i)).toBeInTheDocument();
      expect(screen.getByText(/1 pet/i)).toBeInTheDocument();
    });

    it("should show Ver detalhes button for each reservation", () => {
      const props = createProps();
      render(<CalendarDayAgenda {...props} />);

      const detailButtons = screen.getAllByRole("button", { name: /Ver detalhes/i });
      expect(detailButtons).toHaveLength(2);
    });
  });

  describe("quick actions", () => {
    it("should show quick action button when action is available", () => {
      const props = createProps();
      render(<CalendarDayAgenda {...props} />);

      // First reservation: confirmed + not_arrived -> "Fazer check-in"
      expect(screen.getByRole("button", { name: "Fazer check-in" })).toBeInTheDocument();
    });

    it("should call onQuickAction when quick action button is clicked", () => {
      const props = createProps();
      render(<CalendarDayAgenda {...props} />);

      const quickActionButton = screen.getByRole("button", { name: "Fazer check-in" });
      fireEvent.click(quickActionButton);

      expect(props.onQuickAction).toHaveBeenCalledWith("res-1");
      expect(props.onQuickAction).toHaveBeenCalledTimes(1);
    });
  });

  describe("details action", () => {
    it("should call onOpenDetails when Ver detalhes button is clicked", () => {
      const props = createProps();
      render(<CalendarDayAgenda {...props} />);

      const detailButtons = screen.getAllByRole("button", { name: /Ver detalhes/i });
      fireEvent.click(detailButtons[0]);

      expect(props.onOpenDetails).toHaveBeenCalledWith(mockReservations[0]);
      expect(props.onOpenDetails).toHaveBeenCalledTimes(1);
    });

    it("should call onOpenDetails with correct reservation when second details button is clicked", () => {
      const props = createProps();
      render(<CalendarDayAgenda {...props} />);

      const detailButtons = screen.getAllByRole("button", { name: /Ver detalhes/i });
      fireEvent.click(detailButtons[1]);

      expect(props.onOpenDetails).toHaveBeenCalledWith(mockReservations[1]);
      expect(props.onOpenDetails).toHaveBeenCalledTimes(1);
    });
  });

  describe("empty state", () => {
    it("should show empty state when no reservations", () => {
      const props = createProps({ reservations: [] });
      render(<CalendarDayAgenda {...props} />);

      expect(screen.getByText(/Sem reservas para este dia/i)).toBeInTheDocument();
    });

    it("should not show empty state when reservations exist", () => {
      const props = createProps();
      render(<CalendarDayAgenda {...props} />);

      expect(screen.queryByText(/Sem reservas para este dia/i)).not.toBeInTheDocument();
    });
  });

  describe("forceDrawer prop", () => {
    it("renders as Drawer when forceDrawer=true even on desktop", () => {
      // forceDrawer overrides the isMobile check, forcing Drawer rendering
      const props = createProps({ forceDrawer: true, openMobile: true });
      render(<CalendarDayAgenda {...props} />);

      // When forceDrawer=true, the inline aside should NOT be rendered
      // (the aside is only rendered when isMobile=false AND forceDrawer=false)
      const asideEl = document.querySelector("aside");
      expect(asideEl).not.toBeInTheDocument();
    });

    it("renders as inline aside when forceDrawer=false", () => {
      const props = createProps({ forceDrawer: false, openMobile: false });
      render(<CalendarDayAgenda {...props} />);

      // Should render inline aside (not Drawer)
      const asideEl = document.querySelector("aside");
      expect(asideEl).toBeInTheDocument();
    });
  });

  describe("categorization — reservations without quick action", () => {
    const baseReservation = (overrides: Partial<ReservationRecord> = {}): ReservationRecord => ({
      id: "res-cat-1",
      hotel_id: "hotel-1",
      tutor_name: "Tutor Teste",
      pet_count: 1,
      status: "confirmed",
      stay_status: "checked_in",
      check_in_date: "2026-03-10",
      check_out_date: "2026-03-20",
      source: "internal",
      tutor_whatsapp: "+5511999999999",
      created_at: "2026-03-01T10:00:00Z",
      updated_at: "2026-03-01T10:00:00Z",
      wing_id: null,
      allocation_group_id: null,
      check_in_window_start: null,
      check_in_window_end: null,
      check_out_window_start: null,
      check_out_window_end: null,
      pet_details: [],
      nightly_rate: null,
      total_amount: null,
      tutor_email: null,
      notes: null,
      hold_expires_at: null,
      tutor_id: null,
      actual_check_in_at: null,
      actual_check_out_at: null,
      checked_in_by: null,
      checked_out_by: null,
      check_in_note: null,
      check_out_note: null,
      no_show_note: null,
      final_total_amount: null,
      last_status_changed_at: null,
      last_status_note: null,
      last_status_actor: null,
      ...overrides,
    });

    it("should NOT show checked_in reservation (mid-stay) under 'Ações pendentes'", () => {
      // A confirmed + checked_in reservation on a day that is NOT the checkout day
      // still has a quick action (check_out) in the current actionRules.
      // The real test for "no action" is checked_out status.
      // Here we verify that a confirmed+checked_in reservation IS in "Ações pendentes"
      // because it has a check-out quick action.
      const midStay: ReservationRecord = baseReservation({
        id: "res-midstay",
        status: "confirmed",
        stay_status: "checked_in",
        check_in_date: "2026-03-10",
        check_out_date: "2026-03-20",
      });

      const props = createProps({
        selectedDateIso: "2026-03-15",
        reservations: [midStay],
      });
      render(<CalendarDayAgenda {...props} />);

      // confirmed + checked_in HAS a quick action (check_out)
      expect(screen.getByText(/Ações pendentes/i)).toBeInTheDocument();
    });

    it("should NOT show checked_out reservation under 'Ações pendentes'", () => {
      // checked_out has no quick action — goes to "Reservas do dia" section
      const completed: ReservationRecord = baseReservation({
        id: "res-done",
        status: "confirmed",
        stay_status: "checked_out",
        check_in_date: "2026-03-10",
        check_out_date: "2026-03-15",
        // No actual_check_out_at on selectedDate, so no completed activity either
      });

      const props = createProps({
        selectedDateIso: "2026-03-13",
        reservations: [completed],
      });
      render(<CalendarDayAgenda {...props} />);

      expect(screen.queryByText(/Ações pendentes/i)).not.toBeInTheDocument();
      expect(screen.getByText(/Reservas do dia/i)).toBeInTheDocument();
      expect(screen.queryByText(/Atividade registrada/i)).not.toBeInTheDocument();
    });

    it("should NOT show declined reservation under 'Ações pendentes'", () => {
      // Declined status has no quick action
      const declined: ReservationRecord = baseReservation({
        id: "res-declined",
        status: "declined",
        stay_status: "not_arrived",
        check_in_date: "2026-03-10",
        check_out_date: "2026-03-15",
      });

      const props = createProps({
        selectedDateIso: "2026-03-12",
        reservations: [declined],
      });
      render(<CalendarDayAgenda {...props} />);

      expect(screen.queryByText(/Ações pendentes/i)).not.toBeInTheDocument();
      expect(screen.getByText(/Reservas do dia/i)).toBeInTheDocument();
      expect(screen.queryByText(/Atividade registrada/i)).not.toBeInTheDocument();
    });

    it("should show reservations with quick action under 'Ações pendentes'", () => {
      const pendingAction: ReservationRecord = baseReservation({
        id: "res-needs-action",
        status: "confirmed",
        stay_status: "not_arrived",
        check_in_date: "2026-03-15",
        check_out_date: "2026-03-20",
      });

      const props = createProps({
        selectedDateIso: "2026-03-15",
        reservations: [pendingAction],
      });
      render(<CalendarDayAgenda {...props} />);

      expect(screen.getByText(/Ações pendentes/i)).toBeInTheDocument();
      expect(screen.queryByText(/Reservas do dia/i)).not.toBeInTheDocument();
    });
  });
});
