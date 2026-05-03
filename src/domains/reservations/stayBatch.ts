import type { ReservationRecord } from "@/domains/reservations/repositories/reservations";
import { updateReservationStay } from "@/domains/reservations/repositories/reservations";

type StayStatus = "checked_in" | "checked_out" | "no_show" | "not_arrived";

export type BatchStayUpdateItem = {
  id: string;
  stayStatus: StayStatus;
  actualCheckInAt?: string;
  actualCheckOutAt?: string;
  checkedInBy?: string | null;
  checkedOutBy?: string | null;
  checkInNote?: string | null;
  checkOutNote?: string | null;
  noShowNote?: string | null;
  checkOutDate?: string;
  finalTotalAmount?: number | null;
  checkInSignatureStatus?: "collected" | "skipped";
};

type UpdateFn = (item: BatchStayUpdateItem) => Promise<ReservationRecord | null>;

/**
 * Execute stay updates sequentially across the given reservations.
 * Accumulates successful updates, stops on first failure, and throws
 * an aggregated error with the same shape the screens currently produce.
 *
 * Accepts an optional `updateFn` override for testability.
 */
export async function batchUpdateStays(
  items: BatchStayUpdateItem[],
  updateFn: UpdateFn = updateReservationStay as UpdateFn,
): Promise<ReservationRecord[]> {
  const updates: ReservationRecord[] = [];
  const errors: { reservationId: string; error: string }[] = [];

  for (const item of items) {
    try {
      const updated = await updateFn(item);
      if (updated) {
        updates.push(updated);
      }
    } catch (err) {
      errors.push({
        reservationId: item.id,
        error: err instanceof Error ? err.message : "Erro desconhecido",
      });
      break;
    }
  }

  if (errors.length > 0) {
    const succeeded = updates.length;
    const failed = errors.length;
    throw new Error(
      `${succeeded} reserva(s) atualizada(s). ${failed} falhou: ${errors[0].error}`,
    );
  }

  return updates;
}
