import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PendingAction } from "./types";
import { STATUS_META } from "./constants";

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
  const [note, setNote] = useState("");

  useEffect(() => {
    setNote("");
  }, [pendingAction]);

  const requiresNote = pendingAction?.action.requiresNote ?? false;
  const targetStatus = pendingAction ? STATUS_META[pendingAction.action.target] : null;
  const disableSubmit = isSubmitting || (requiresNote && !note.trim());

  return (
    <Dialog open={Boolean(pendingAction)} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      {pendingAction ? (
        <DialogContent className="rounded-2xl">
          <DialogHeader>
            <DialogTitle>{pendingAction.action.label}</DialogTitle>
            <DialogDescription>
              O pedido de {pendingAction.reservation.tutor_name} ficará marcado como{" "}
              <span className="font-semibold text-ink-900">{targetStatus?.label}</span>.{" "}
              {targetStatus?.description}
            </DialogDescription>
          </DialogHeader>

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
            />
          </div>

          <DialogFooter className="gap-2 pt-2">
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
              onClick={() => onConfirm(note.trim() ? note.trim() : null)}
              disabled={disableSubmit}
            >
              {isSubmitting ? "Atualizando..." : pendingAction.action.label}
            </Button>
          </DialogFooter>
        </DialogContent>
      ) : null}
    </Dialog>
  );
}
