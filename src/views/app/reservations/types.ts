import type { ReservationRecord, ReservationStatus, ReservationStayStatus } from "@/lib/supabase/reservations";
export type { ReservationRecord };

export type ReservationFilterKey = "pending" | "contacted" | "confirmed" | "closed" | "all";

export interface ReservationFilter {
    key: ReservationFilterKey;
    label: string;
    helper: string;
    statuses: ReservationStatus[];
}

export type PetDetail = {
    species?: string;
    count?: number;
    name?: string;
    notes?: string | null;
    petId?: string;
};

export type ReservationAction = {
    target: ReservationStatus;
    label: string;
    variant: "default" | "secondary" | "destructive" | "outline";
    icon: React.ElementType;
    requiresNote?: boolean;
    noteLabel?: string;
    warning?: string;
};

export type PendingAction = {
    reservation: ReservationRecord;
    action: ReservationAction;
};

export type ReservationStayAction = "check_in" | "check_out" | "no_show" | "revert_no_show";

export type PendingStayAction = {
    reservation: ReservationRecord;
    action: ReservationStayAction;
    groupReservations?: ReservationRecord[];
};

export type ReservationListItem =
    | { type: "single"; reservation: ReservationRecord }
    | { type: "group"; groupId: string; reservations: ReservationRecord[] };

export interface ReservationStats {
    pending: number;
    contacted: number;
    confirmed: number;
    upcomingCheckins: number;
}

export type SignaturePayload = {
    signedByName: string;
    dataUrl: string;
    consentText: string;
    consentVersion: string;
    signedAt: string;
};
