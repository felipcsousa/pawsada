import type { ReservationRecord, ReservationStatus } from "@/lib/supabase/reservations";
import type { ReservationAction } from "@/views/app/reservations/types";
import { STATUS_ACTIONS } from "@/views/app/reservations/constants";

export type CalendarQuickAction =
  | { kind: "stay"; label: string; stayAction: "check_in" | "check_out" | "no_show" | "revert_no_show" }
  | { kind: "status"; label: string; statusAction: ReservationAction };

export function getCalendarQuickAction(
  reservation: ReservationRecord,
  todayIso: string,
): CalendarQuickAction | null {
  const { status, stay_status } = reservation;

  // Rule 1: confirmed + not_arrived → check_in
  if (status === "confirmed" && stay_status === "not_arrived") {
    return {
      kind: "stay",
      label: "Fazer check-in",
      stayAction: "check_in",
    };
  }

  // Rule 2: confirmed + checked_in → check_out
  if (status === "confirmed" && stay_status === "checked_in") {
    return {
      kind: "stay",
      label: "Fazer check-out",
      stayAction: "check_out",
    };
  }

  // Rule 3: pending_owner_confirmation → "Marcar contato"
  if (status === "pending_owner_confirmation") {
    const action = STATUS_ACTIONS.pending_owner_confirmation?.[0];
    if (action) {
      return {
        kind: "status",
        label: action.label,
        statusAction: action,
      };
    }
  }

  // Rule 4: owner_contacted → "Confirmar reserva"
  if (status === "owner_contacted") {
    const action = STATUS_ACTIONS.owner_contacted?.[0];
    if (action) {
      return {
        kind: "status",
        label: action.label,
        statusAction: action,
      };
    }
  }

  // Rule 5: All other states → null
  return null;
}
