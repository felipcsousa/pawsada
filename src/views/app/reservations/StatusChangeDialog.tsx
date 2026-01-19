import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PendingAction } from "./types";
import { STATUS_META } from "./constants";
import { useIsMobile } from "@/hooks/use-mobile";

interface StatusChangeDialogProps {
  pendingAction: PendingAction | null;
  onClose: () => void;
  onConfirm: (note?: string | null) => void;
  isSubmitting: boolean;
}

export function StatusChangeDialog({
  pendingAction,
  onClose,
  onConfirm,
  isSubmitting,
}: StatusChangeDialogProps) {
  const isMobile = useIsMobile();
  const [note, setNote] = useState("");

  useEffect(() => {
    setNote("");
  }, [pendingAction]);

  if (!pendingAction) return null;

  const requiresNote = pendingAction.action.requiresNote ?? false;
  const targetStatus = STATUS_META[pendingAction.action.target];
  const disableSubmit = isSubmitting || (requiresNote && !note.trim());

  const content = (
    <StatusChangeForm
      pendingAction={pendingAction}
      note={note}
      setNote={setNote}
      requiresNote={requiresNote}
    />
  );

  const footer = (
    <>
      <Button
        type="button"
        variant="outline"
        className="rounded-full flex-1"
        onClick={onClose}
        disabled={isSubmitting}
      >
        Cancelar
      </Button>
      <Button
        type="button"
        className="rounded-full flex-1"
        onClick={() => onConfirm(note.trim() ? note.trim() : null)}
        disabled={disableSubmit}
      >
        {isSubmitting ? "Atualizando..." : pendingAction.action.label}
      </Button>
    </>
  );

  if (isMobile) {
    return (
      <Drawer open={Boolean(pendingAction)} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
        <DrawerContent>
          <div className="px-4 pb-8 space-y-6">
            <DrawerHeader className="px-0 pt-6">
              <DrawerTitle>{pendingAction.action.label}</DrawerTitle>
              <DrawerDescription>
                O pedido de {pendingAction.reservation.tutor_name} ficará marcado como{" "}
                <span className="font-semibold text-ink-900">{targetStatus?.label}</span>.{" "}
                {targetStatus?.description}
              </DrawerDescription>
            </DrawerHeader>
            {content}
            <DrawerFooter className="px-0 flex-row gap-2">
              {footer}
            </DrawerFooter>
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={Boolean(pendingAction)} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="rounded-2xl">
        <DialogHeader>
          <DialogTitle>{pendingAction.action.label}</DialogTitle>
          <DialogDescription>
            O pedido de {pendingAction.reservation.tutor_name} ficará marcado como{" "}
            <span className="font-semibold text-ink-900">{targetStatus?.label}</span>.{" "}
            {targetStatus?.description}
          </DialogDescription>
        </DialogHeader>
        {content}
        <DialogFooter className="gap-2 pt-2">
          {footer}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface StatusChangeFormProps {
  pendingAction: PendingAction;
  note: string;
  setNote: (note: string) => void;
  requiresNote: boolean;
}

function StatusChangeForm({
  pendingAction,
  note,
  setNote,
  requiresNote,
}: StatusChangeFormProps) {
  return (
    <div className="space-y-4">
      {pendingAction.action.warning ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {pendingAction.action.warning}
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="status-note">
          {pendingAction.action.noteLabel ?? "Nota interna"}
          {!requiresNote ? " (opcional)" : ""}
        </Label>
        <Textarea
          id="status-note"
          rows={4}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Registre o contexto para os demais membros do time."
          className="rounded-xl"
        />
      </div>
    </div>
  );
}
