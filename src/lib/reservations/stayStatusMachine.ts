import type { ReservationStayStatus } from "@/lib/supabase/reservations";

/**
 * Valid stay status transitions.
 * Each key is the current status, and the array contains allowed target statuses.
 */
export const VALID_STAY_TRANSITIONS: Record<ReservationStayStatus, ReservationStayStatus[]> = {
    not_arrived: ["checked_in", "no_show"],
    checked_in: ["checked_out"],
    checked_out: [], // Terminal state - no transitions allowed
    no_show: ["not_arrived"], // Can revert if tutor eventually shows up
};

/**
 * Check if a stay status transition is valid.
 */
export function isValidStayTransition(
    from: ReservationStayStatus,
    to: ReservationStayStatus
): boolean {
    const allowed = VALID_STAY_TRANSITIONS[from];
    return allowed.includes(to);
}

/**
 * Error thrown when an invalid stay status transition is attempted.
 */
export class InvalidStayTransitionError extends Error {
    readonly from: ReservationStayStatus;
    readonly to: ReservationStayStatus;

    constructor(from: ReservationStayStatus, to: ReservationStayStatus) {
        const fromLabel = STAY_STATUS_LABELS[from];
        const toLabel = STAY_STATUS_LABELS[to];
        super(`Transição inválida: não é possível ir de "${fromLabel}" para "${toLabel}".`);
        this.name = "InvalidStayTransitionError";
        this.from = from;
        this.to = to;
    }
}

/**
 * Human-readable labels for stay statuses (for error messages).
 */
const STAY_STATUS_LABELS: Record<ReservationStayStatus, string> = {
    not_arrived: "Aguardando chegada",
    checked_in: "Hospedado",
    checked_out: "Check-out realizado",
    no_show: "Não compareceu",
};

/**
 * Validate and return the transition, throwing if invalid.
 */
export function assertValidStayTransition(
    from: ReservationStayStatus,
    to: ReservationStayStatus
): void {
    if (!isValidStayTransition(from, to)) {
        throw new InvalidStayTransitionError(from, to);
    }
}
