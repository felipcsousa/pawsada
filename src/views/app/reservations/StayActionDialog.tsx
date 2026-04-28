import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PendingStayAction, ReservationStayAction, SignaturePayload } from "./types";
import { formatDisplayDate } from "./utils";
import { SignatureCaptureSurface } from "./SignatureCaptureSurface";

type StayActionPayload = {
  action: ReservationStayAction;
  timestampIso: string;
  checkOutDate?: string;
  finalTotalAmount?: number | null;
  note?: string | null;
  applyToGroup?: boolean;
  signature?: SignaturePayload | null;
};

interface StayActionDialogProps {
  pendingAction: PendingStayAction | null;
  onClose: () => void;
  onConfirm: (payload: StayActionPayload) => void;
  isSubmitting: boolean;
}

function toLocalDateTimeInput(iso: string) {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

function toIsoFromLocal(localValue: string) {
  return new Date(localValue).toISOString();
}

export function StayActionDialog({
  pendingAction,
  onClose,
  onConfirm,
  isSubmitting,
}: StayActionDialogProps) {
  const reservation = pendingAction?.reservation ?? null;
  const groupReservations = pendingAction?.groupReservations ?? [];
  const action = pendingAction?.action ?? null;
  const [timestampLocal, setTimestampLocal] = useState("");
  const [checkOutDate, setCheckOutDate] = useState("");
  const [finalAmount, setFinalAmount] = useState("");
  const [note, setNote] = useState("");
  const [applyToGroup, setApplyToGroup] = useState(false);
  const [signatureData, setSignatureData] = useState<SignaturePayload | null>(null);
  const [isSignatureSurfaceOpen, setIsSignatureSurfaceOpen] = useState(false);

  useEffect(() => {
    if (!reservation || !action) return;
    const now = new Date().toISOString();
    const checkOutDateDefault = reservation.check_out_date
      ? (() => {
          const noonIso = reservation.check_out_date + "T12:00:00";
          if (reservation.actual_check_in_at) {
            return new Date(noonIso).getTime() < new Date(reservation.actual_check_in_at).getTime()
              ? reservation.actual_check_in_at
              : noonIso;
          }
          return noonIso;
        })()
      : now;
    const timestampDefault =
      action === "check_in"
        ? reservation.actual_check_in_at ?? now
        : action === "check_out"
          ? reservation.actual_check_out_at ?? checkOutDateDefault
          : now;
    setTimestampLocal(toLocalDateTimeInput(timestampDefault));
    setCheckOutDate(reservation.check_out_date ?? "");
    setFinalAmount(
      reservation.final_total_amount !== null && reservation.final_total_amount !== undefined
        ? String(reservation.final_total_amount)
        : reservation.total_amount !== null && reservation.total_amount !== undefined
          ? String(reservation.total_amount)
          : "",
    );
    setNote("");
    setApplyToGroup(false);
    setSignatureData(null);
    setIsSignatureSurfaceOpen(false);
  }, [reservation, action]);

  const actionTitle = useMemo(() => {
    switch (action) {
      case "check_in":
        return "Fazer check-in";
      case "check_out":
        return "Fazer check-out";
      case "no_show":
        return "Marcar não compareceu";
      case "revert_no_show":
        return "Reabrir check-in";
      default:
        return "Atualizar estadia";
    }
  }, [action]);

  const actionDescription = useMemo(() => {
    if (!reservation || !action) return null;
    switch (action) {
      case "check_in":
        return `Confirmar entrada para ${reservation.tutor_name} (${reservation.pet_count} pet${reservation.pet_count > 1 ? "s" : ""
          }).`;
      case "check_out":
        return "Finalize a estadia e ajuste a data/valor se necessário.";
      case "no_show":
        return "Use quando o tutor não compareceu até o fim do dia de check-in.";
      case "revert_no_show":
        return "Remove o status de não compareceu e reabre o check-in.";
      default:
        return null;
    }
  }, [action, reservation]);

  const canApplyToGroup = action === "check_in" && groupReservations.length > 1;
  const requiresTimestamp = action === "check_in" || action === "check_out" || action === "no_show";
  const todayIso = format(new Date(), "yyyy-MM-dd");

  const timestampIso = useMemo(() => (timestampLocal ? toIsoFromLocal(timestampLocal) : ""), [timestampLocal]);
  const selectedCheckInDate = useMemo(() => timestampLocal.slice(0, 10), [timestampLocal]);

  // BUG-02: Validate check-in timestamp is within reasonable range (±24h from expected date)
  const checkInTimestampInvalid = useMemo(() => {
    if (!reservation || action !== "check_in" || !timestampIso) return false;
    const expectedDate = new Date(reservation.check_in_date + "T12:00:00");
    const actualDate = new Date(timestampIso);
    const diffHours = Math.abs(actualDate.getTime() - expectedDate.getTime()) / (1000 * 60 * 60);
    return diffHours > 24; // Allow up to 24h deviation
  }, [action, reservation, timestampIso]);

  const requiresNote = useMemo(() => {
    if (!reservation || !action) return false;
    if (action === "no_show") return true;
    if (action === "check_in") return selectedCheckInDate !== reservation.check_in_date;
    if (action === "check_out") return checkOutDate !== reservation.check_out_date;
    return false;
  }, [action, checkOutDate, reservation, selectedCheckInDate]);

  const noShowDateInvalid = useMemo(() => {
    if (!reservation || action !== "no_show") return false;
    return reservation.check_in_date > todayIso;
  }, [action, reservation, todayIso]);

  const checkOutDateInvalid = useMemo(() => {
    if (!reservation || action !== "check_out") return false;
    if (!checkOutDate) return true;
    return checkOutDate < reservation.check_in_date;
  }, [action, checkOutDate, reservation]);

  const checkOutTimestampInvalid = useMemo(() => {
    if (!reservation || action !== "check_out" || !timestampIso) return false;
    if (!reservation.actual_check_in_at) return false;
    return new Date(timestampIso).getTime() < new Date(reservation.actual_check_in_at).getTime();
  }, [action, reservation, timestampIso]);

  const finalAmountValue = useMemo(() => {
    if (action !== "check_out") return undefined;
    if (!finalAmount.trim()) return undefined;
    const parsed = Number(finalAmount);
    return Number.isNaN(parsed) ? null : parsed;
  }, [action, finalAmount]);

  const finalAmountInvalid = action === "check_out" && finalAmount.trim() && finalAmountValue === null;

  const disableSubmit =
    isSubmitting ||
    (requiresTimestamp && !timestampLocal) ||
    (action === "check_in" && checkInTimestampInvalid) ||
    (action === "check_out" && (checkOutDateInvalid || checkOutTimestampInvalid || finalAmountInvalid)) ||
    (action === "no_show" && noShowDateInvalid) ||
    (requiresNote && !note.trim());

  // MUST be called before any early returns (Rules of Hooks)
  const isMobile = useIsMobile();

  if (!pendingAction || !reservation || !action) return null;

  // Shared form content
  const formContent = (
    <div className="space-y-4">
      {requiresTimestamp ? (
        <div className="space-y-1">
          <Label htmlFor="stay-timestamp">Data e hora</Label>
          <Input
            id="stay-timestamp"
            type="datetime-local"
            value={timestampLocal}
            onChange={(event) => setTimestampLocal(event.target.value)}
          />
          {action === "check_in" && checkInTimestampInvalid ? (
            <p className="text-xs text-destructive">
              A data/hora deve ser próxima da data esperada de check-in ({formatDisplayDate(reservation.check_in_date)}).
            </p>
          ) : null}
          {action === "no_show" && noShowDateInvalid ? (
            <p className="text-xs text-destructive">
              O status de não compareceu só pode ser marcado a partir de {formatDisplayDate(reservation.check_in_date)}.
            </p>
          ) : null}
        </div>
      ) : null}

      {action === "check_out" ? (
        <div className="space-y-1">
          <Label htmlFor="stay-checkout-date">Data de saída</Label>
          <Input
            id="stay-checkout-date"
            type="date"
            value={checkOutDate}
            min={reservation.check_in_date}
            onChange={(event) => setCheckOutDate(event.target.value)}
          />
          {checkOutDateInvalid ? (
            <p className="text-xs text-destructive">
              A data de saída precisa ser igual ou após {formatDisplayDate(reservation.check_in_date)}.
            </p>
          ) : null}
          {checkOutTimestampInvalid ? (
            <p className="text-xs text-destructive">
              O horário de check-out não pode ser anterior ao check-in real.
            </p>
          ) : null}
        </div>
      ) : null}

      {action === "check_out" ? (
        <div className="space-y-1">
          <Label htmlFor="stay-final-amount">Valor final (opcional)</Label>
          <Input
            id="stay-final-amount"
            type="number"
            step="0.01"
            inputMode="decimal"
            value={finalAmount}
            onChange={(event) => setFinalAmount(event.target.value)}
          />
          {finalAmountInvalid ? (
            <p className="text-xs text-destructive">Informe um valor numérico válido.</p>
          ) : null}
        </div>
      ) : null}

      {canApplyToGroup ? (
        <div className="flex items-start gap-2 rounded-xl border border-ink-100 bg-ink-50/60 px-3 py-2">
          <Checkbox
            id="stay-apply-group"
            checked={applyToGroup}
            onCheckedChange={(checked) => setApplyToGroup(Boolean(checked))}
          />
          <Label htmlFor="stay-apply-group" className="text-xs text-ink-700">
            Aplicar check-in a todas as {groupReservations.length} reservas do grupo
          </Label>
        </div>
      ) : null}

      {requiresNote ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Ajuste fora do combinado. Registre o motivo para manter o historico.
        </div>
      ) : null}

      {(action === "check_in" || action === "check_out") ? (
        <div className="rounded-xl border border-ink-100 bg-ink-50/60 px-3 py-3">
          {signatureData ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-ink-700">
                  Assinatura coletada
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="min-h-[44px] text-xs text-ink-500"
                  onClick={() => setIsSignatureSurfaceOpen(true)}
                >
                  Refazer
                </Button>
              </div>
              <div className="rounded-lg border border-ink-100 bg-white p-2">
                <img
                  src={signatureData.dataUrl}
                  alt="Assinatura"
                  className="h-16 w-full object-contain"
                />
              </div>
              <p className="text-xs text-ink-500">
                {signatureData.signedByName}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-ink-600">
                Registre a assinatura do responsavel para documentar este atendimento.
              </p>
              <Button
                type="button"
                variant="outline"
                className="min-h-[44px] w-full text-sm"
                onClick={() => setIsSignatureSurfaceOpen(true)}
              >
                Coletar assinatura
              </Button>
            </div>
          )}
        </div>
      ) : null}

      <div className="space-y-1">
        <Label htmlFor="stay-note">Nota interna {requiresNote ? "" : "(opcional)"}</Label>
        <Textarea
          id="stay-note"
          rows={3}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Ex.: tutor avisou atraso, estadia estendida, etc."
        />
      </div>
    </div>
  );

  // Shared footer content
  const footerContent = (
    <>
      <Button
        type="button"
        variant="outline"
        className="rounded-full"
        onClick={onClose}
        disabled={isSubmitting}
      >
        Cancelar
      </Button>
      <Button
        type="button"
        className="rounded-full"
        onClick={() =>
          onConfirm({
            action,
            timestampIso,
            checkOutDate: action === "check_out" ? checkOutDate : undefined,
            finalTotalAmount:
              action === "check_out"
                ? finalAmountValue === null
                  ? undefined
                  : finalAmountValue
                : undefined,
            note: note.trim() ? note.trim() : null,
            applyToGroup,
            signature: signatureData,
          })
        }
        disabled={disableSubmit}
      >
        {isSubmitting ? "Atualizando..." : actionTitle}
      </Button>
    </>
  );

  // Mobile: Bottom Drawer
  if (isMobile) {
    return (
      <>
        <Drawer open={Boolean(pendingAction)} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
          <DrawerContent className="max-h-[90vh] rounded-t-3xl flex flex-col">
            <DrawerHeader className="px-6 pt-6 pb-2 shrink-0 text-left">
              <DrawerTitle>{actionTitle}</DrawerTitle>
              <DrawerDescription>{actionDescription}</DrawerDescription>
            </DrawerHeader>
            <div className="flex-1 overflow-y-auto px-6 pb-6">
              {formContent}
            </div>
            <DrawerFooter className="border-t border-ink-100 px-6 py-4 shrink-0 gap-2">
              {footerContent}
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
        <SignatureCaptureSurface
          open={isSignatureSurfaceOpen}
          onOpenChange={setIsSignatureSurfaceOpen}
          signatureKind={action as "check_in" | "check_out"}
          signerName={reservation.tutor_name}
          onSave={(data) => {
            setSignatureData(data);
            setIsSignatureSurfaceOpen(false);
          }}
        />
      </>
    );
  }

  // Desktop: Dialog
  return (
    <>
      <Dialog open={Boolean(pendingAction)} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>{actionTitle}</DialogTitle>
            <DialogDescription>{actionDescription}</DialogDescription>
          </DialogHeader>
          {formContent}
          <DialogFooter className="gap-2 pt-2">
            {footerContent}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <SignatureCaptureSurface
        open={isSignatureSurfaceOpen}
        onOpenChange={setIsSignatureSurfaceOpen}
        signatureKind={action as "check_in" | "check_out"}
        signerName={reservation.tutor_name}
        onSave={(data) => {
          setSignatureData(data);
          setIsSignatureSurfaceOpen(false);
        }}
      />
    </>
  );
}
