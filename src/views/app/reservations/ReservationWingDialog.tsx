import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ReservationRecord } from "@/lib/supabase/reservations";
import type { WingWithRelations } from "@/lib/supabase/wings";
import { wingSupportsRequest } from "@/lib/capacity/capacityEngine";
import { cn } from "@/lib/utils";

type ReservationWingDialogProps = {
  reservation: ReservationRecord | null;
  wings: WingWithRelations[];
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (payload: { reservationId: string; newWingId: string; recalculatePrice: boolean; note?: string | null }) => void;
};

export function ReservationWingDialog({
  reservation,
  wings,
  isSubmitting,
  onClose,
  onConfirm,
}: ReservationWingDialogProps) {
  const [selectedWingId, setSelectedWingId] = useState("");
  const [recalculatePrice, setRecalculatePrice] = useState(true);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!reservation) return;
    setSelectedWingId(reservation.wing_id ?? "");
    setRecalculatePrice(true);
    setNote("");
  }, [reservation]);

  const petSpecies = useMemo(() => {
    if (!reservation) return [];
    const details = Array.isArray(reservation.pet_details) ? reservation.pet_details : [];
    return details
      .map((pet) => (pet as { species?: "dog" | "cat" }).species)
      .filter((value): value is "dog" | "cat" => Boolean(value));
  }, [reservation]);

  const wingOptions = useMemo(() => {
    if (!reservation) return [];
    return wings.map((wing) => {
      const supports = petSpecies.length
        ? wingSupportsRequest({ wing, species: petSpecies, petCount: reservation.pet_count })
        : true;
      return { wing, supports };
    });
  }, [reservation, wings, petSpecies]);

  const currentWingName = useMemo(() => {
    if (!reservation?.wing_id) return null;
    return wings.find((wing) => wing.id === reservation.wing_id)?.name ?? null;
  }, [reservation, wings]);

  const selectedOption = wingOptions.find((option) => option.wing.id === selectedWingId);
  const selectedInvalid = selectedOption ? !selectedOption.supports : false;
  const disableSubmit =
    isSubmitting ||
    !reservation ||
    !selectedWingId ||
    selectedInvalid ||
    selectedWingId === reservation.wing_id;

  // MUST be called before any early returns (Rules of Hooks)
  const isMobile = useIsMobile();

  if (!reservation) return null;

  // Shared form content
  const formContent = (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>Ala disponível</Label>
        <div className="space-y-2">
          {wingOptions.map(({ wing, supports }) => (
            <button
              key={wing.id}
              type="button"
              onClick={() => supports && setSelectedWingId(wing.id)}
              className={cn(
                "w-full rounded-2xl border px-4 py-3 text-left text-sm transition",
                selectedWingId === wing.id
                  ? "border-brand-300 bg-brand-50"
                  : "border-ink-200 hover:border-ink-300",
                !supports ? "cursor-not-allowed opacity-60" : "",
              )}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-ink-900">{wing.name}</p>
                  <p className="text-xs text-ink-500">
                    {wing.allowed_species.join(" / ")}
                    {wing.capacity_control
                      ? ` · ${wing.max_pets} pets`
                      : " · Simplificado"}
                  </p>
                </div>
                {selectedWingId === wing.id ? (
                  <span className="text-xs font-semibold text-brand-600">Selecionada</span>
                ) : null}
              </div>
              {!supports ? (
                <p className="mt-2 text-xs text-rose-600">Não suporta a espécie/quantidade atual.</p>
              ) : null}
            </button>
          ))}
        </div>
        {selectedWingId === reservation.wing_id ? (
          <p className="text-xs text-ink-500">Selecione uma ala diferente para continuar.</p>
        ) : null}
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-ink-100 bg-ink-50/60 px-3 py-2">
        <Checkbox
          id="recalculate-price"
          checked={recalculatePrice}
          onCheckedChange={(checked) => setRecalculatePrice(Boolean(checked))}
        />
        <Label htmlFor="recalculate-price" className="text-xs text-ink-700">
          Recalcular valor com base na nova ala
        </Label>
      </div>

      <div className="space-y-1">
        <Label htmlFor="wing-note">Nota interna (opcional)</Label>
        <Textarea
          id="wing-note"
          rows={3}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Ex.: mudança por upgrade comercial"
        />
      </div>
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
            newWingId: selectedWingId,
            recalculatePrice,
            note: note.trim() ? note.trim() : null,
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
            <DrawerTitle>Alterar ala</DrawerTitle>
            <DrawerDescription>
              Escolha a nova ala para esta reserva. {currentWingName ? `Atual: ${currentWingName}.` : ""}
            </DrawerDescription>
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
          <DialogTitle>Alterar ala</DialogTitle>
          <DialogDescription>
            Escolha a nova ala para esta reserva. {currentWingName ? `Atual: ${currentWingName}.` : ""}
          </DialogDescription>
        </DialogHeader>
        {formContent}
        <DialogFooter className="gap-2 pt-2">
          {footerContent}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
