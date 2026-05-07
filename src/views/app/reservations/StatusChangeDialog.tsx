import { useState, useEffect } from "react";
import { ResponsiveSurface } from "@/components/ui/responsive-surface";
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

  if (!pendingAction) return null;

  const requiresNote = pendingAction.action.requiresNote ?? false;
  const targetStatus = STATUS_META[pendingAction.action.target];
  const disableSubmit = isSubmitting || (requiresNote && !note.trim());

  const description = (
    <>
      O pedido de {pendingAction.reservation.tutor_name} ficará marcado como{" "}
      <span className="font-semibold text-ink-900">{targetStatus?.label}</span>.{" "}
      {targetStatus?.description}
    </>
  );

  const footer = (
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
        onClick={() => onConfirm(note.trim() ? note.trim() : null)}
        disabled={disableSubmit}
      >
        {isSubmitting ? "Atualizando..." : pendingAction.action.label}
      </Button>
    </>
  );

  return (
    <ResponsiveSurface
      open={Boolean(pendingAction)}
      onOpenChange={(nextOpen) => !nextOpen && onClose()}
      title={pendingAction.action.label}
      description={description}
      footer={footer}
    >
      <StatusChangeForm
        pendingAction={pendingAction}
        note={note}
        setNote={setNote}
        requiresNote={requiresNote}
      />
    </ResponsiveSurface>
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
