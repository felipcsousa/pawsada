import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ReservationRecord } from "@/lib/supabase/reservations";
import type { WingWithRelations } from "@/lib/supabase/wings";
import { calculateStayQuote } from "@/lib/capacity/capacityEngine";
import { formatCurrencyBRL } from "./utils";

type ReservationDatesDialogProps = {
  reservation: ReservationRecord | null;
  wing?: WingWithRelations;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (payload: {
    reservationId: string;
    newCheckInDate: string;
    newCheckOutDate: string;
    newCheckInWindowStart?: string | null;
    recalculatePrice: boolean;
    priceAdjustmentReason?: string | null;
  }) => void;
};

export function ReservationDatesDialog({
  reservation,
  wing,
  isSubmitting,
  onClose,
  onConfirm,
}: ReservationDatesDialogProps) {
  const [checkInDate, setCheckInDate] = useState("");
  const [checkOutDate, setCheckOutDate] = useState("");
  const [checkInWindowStart, setCheckInWindowStart] = useState("");
  const [recalculatePrice, setRecalculatePrice] = useState(true);
  const [priceReason, setPriceReason] = useState("");

  useEffect(() => {
    if (!reservation) return;
    setCheckInDate(reservation.check_in_date);
    setCheckOutDate(reservation.check_out_date);
    // Show HH:mm from window_start (which may be null, "HH:mm", or "HH:mm:ss")
    const normalized = reservation.check_in_window_start?.slice(0, 5) ?? "";
    setCheckInWindowStart(normalized);
    setRecalculatePrice(true);
    setPriceReason("");
  }, [reservation]);

  const datesInvalid = !checkInDate || !checkOutDate || checkOutDate <= checkInDate;

  const quote = useMemo(() => {
    if (!reservation || !wing || !recalculatePrice || datesInvalid) return null;
    return calculateStayQuote({
      wing,
      petCount: reservation.pet_count,
      checkInDate,
      checkOutDate,
      pricingTiers: wing.pricing_tiers,
      specialRates: wing.special_rates,
    });
  }, [reservation, wing, recalculatePrice, checkInDate, checkOutDate, datesInvalid]);

  const originalAmount = reservation?.total_amount ?? null;
  const quoteAmount = quote?.totalAmount ?? null;
  const priceChanged =
    recalculatePrice && originalAmount !== null && quoteAmount !== null && Math.abs(quoteAmount - originalAmount) > 0.01;

  const hasWing = Boolean(reservation?.wing_id);
  const disableSubmit =
    isSubmitting ||
    !hasWing ||
    datesInvalid ||
    (recalculatePrice && !quote) ||
    (priceChanged && !priceReason.trim());

  // MUST be called before any early returns (Rules of Hooks)
  const isMobile = useIsMobile();

  if (!reservation) return null;

  // Shared form content
  const formContent = (
    <div className="space-y-4">
      {!hasWing ? (
        <p className="text-xs text-destructive">Defina uma ala antes de alterar as datas.</p>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="reservation-checkin">Nova data de entrada</Label>
          <Input
            id="reservation-checkin"
            type="date"
            value={checkInDate}
            onChange={(event) => setCheckInDate(event.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="reservation-checkout">Nova data de saída</Label>
          <Input
            id="reservation-checkout"
            type="date"
            value={checkOutDate}
            min={checkInDate}
            onChange={(event) => setCheckOutDate(event.target.value)}
          />
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor="reservation-checkin-time">Horário previsto de chegada</Label>
        <Input
          id="reservation-checkin-time"
          type="time"
          value={checkInWindowStart}
          onChange={(event) => setCheckInWindowStart(event.target.value)}
          placeholder="Ex.: 14:00"
        />
        <p className="text-xs text-ink-500">Deixe vazio para usar o horário padrão do hotel.</p>
      </div>

      {datesInvalid ? (
        <p className="text-xs text-destructive">A data de saída precisa ser posterior à entrada.</p>
      ) : null}

      <div className="flex items-start gap-2 rounded-xl border border-ink-100 bg-ink-50/60 px-3 py-2">
        <Checkbox
          id="recalculate-dates"
          checked={recalculatePrice}
          onCheckedChange={(checked) => setRecalculatePrice(Boolean(checked))}
        />
        <Label htmlFor="recalculate-dates" className="text-xs text-ink-700">
          Recalcular valor para o novo período
        </Label>
      </div>

      {recalculatePrice ? (
        <div className="rounded-xl border border-ink-100 bg-white p-4 text-sm text-ink-700">
          <p className="text-xs font-semibold uppercase tracking-widest text-ink-400">Comparativo</p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-ink-500">Valor atual</p>
              <p className="text-lg font-semibold text-ink-900">
                {originalAmount !== null ? formatCurrencyBRL(originalAmount) : "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-ink-500">Novo valor</p>
              <p className="text-lg font-semibold text-ink-900">
                {quoteAmount !== null ? formatCurrencyBRL(quoteAmount) : "—"}
              </p>
            </div>
          </div>
          {quote ? (
            <p className="mt-2 text-xs text-ink-500">
              {quote.totalNights} noite{quote.totalNights > 1 ? "s" : ""} · média{" "}
              {formatCurrencyBRL(quote.nightlyAverage)}
            </p>
          ) : null}
        </div>
      ) : null}

      {priceChanged ? (
        <div className="space-y-1">
          <Label htmlFor="price-reason">Motivo do ajuste de valor</Label>
          <Textarea
            id="price-reason"
            rows={3}
            value={priceReason}
            onChange={(event) => setPriceReason(event.target.value)}
            placeholder="Ex.: promoção, ajuste por capacidade, cortesia..."
          />
          <p className="text-xs text-ink-500">Obrigatório quando há diferença de valor.</p>
        </div>
      ) : null}
    </div>
  );

  // Shared footer content
  const footerContent = (
    <>
      <Button type="button" variant="outline" className="rounded-full" onClick={onClose} disabled={isSubmitting}>
        Cancelar
      </Button>
      <Button
        type="button"
        className="rounded-full"
        onClick={() =>
          onConfirm({
            reservationId: reservation.id,
            newCheckInDate: checkInDate,
            newCheckOutDate: checkOutDate,
            newCheckInWindowStart: checkInWindowStart || null,
            recalculatePrice,
            priceAdjustmentReason: priceReason.trim() ? priceReason.trim() : null,
          })
        }
        disabled={disableSubmit}
      >
        {isSubmitting ? "Atualizando..." : "Confirmar alteração"}
      </Button>
    </>
  );

  // Mobile: Bottom Drawer
  if (isMobile) {
    return (
      <Drawer open={Boolean(reservation)} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
        <DrawerContent className="max-h-[90vh] rounded-t-3xl flex flex-col">
          <DrawerHeader className="px-6 pt-6 pb-2 shrink-0 text-left">
            <DrawerTitle>Alterar datas</DrawerTitle>
            <DrawerDescription>Atualize o período da reserva e recalcule o valor se necessário.</DrawerDescription>
          </DrawerHeader>
          <div className="flex-1 overflow-y-auto px-6 pb-6">
            {formContent}
          </div>
          <DrawerFooter className="border-t border-ink-100 px-6 py-4 shrink-0 gap-2">
            {footerContent}
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    );
  }

  // Desktop: Dialog
  return (
    <Dialog open={Boolean(reservation)} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="rounded-2xl">
        <DialogHeader>
          <DialogTitle>Alterar datas</DialogTitle>
          <DialogDescription>Atualize o período da reserva e recalcule o valor se necessário.</DialogDescription>
        </DialogHeader>
        {formContent}
        <DialogFooter className="gap-2 pt-2">
          {footerContent}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
