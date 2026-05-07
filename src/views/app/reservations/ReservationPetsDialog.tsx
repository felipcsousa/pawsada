import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { ReservationRecord } from "@/domains/reservations";

type PetForm = {
  name: string;
  species: "dog" | "cat";
  notes?: string | null;
};

type ReservationPetsDialogProps = {
  reservation: ReservationRecord | null;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (payload: {
    reservationId: string;
    petCount: number;
    petDetails: PetForm[];
    absentPetCount?: number | null;
    note?: string | null;
  }) => void;
};

const speciesOptions = [
  { label: "Cão", value: "dog" as const },
  { label: "Gato", value: "cat" as const },
];

export function ReservationPetsDialog({
  reservation,
  isSubmitting,
  onClose,
  onConfirm,
}: ReservationPetsDialogProps) {
  const [petDetails, setPetDetails] = useState<PetForm[]>([]);
  const [absentPetCount, setAbsentPetCount] = useState(0);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!reservation) return;
    const rawDetails = Array.isArray(reservation.pet_details) ? reservation.pet_details : [];
    const mapped = rawDetails.length
      ? rawDetails.map((pet) => ({
        name: (pet as { name?: string }).name ?? "",
        species: ((pet as { species?: "dog" | "cat" }).species ?? "dog") as "dog" | "cat",
        notes: (pet as { notes?: string | null }).notes ?? null,
      }))
      : Array.from({ length: reservation.pet_count }, () => ({ name: "", species: "dog" as const, notes: null }));
    setPetDetails(mapped);
    setAbsentPetCount(reservation.absent_pet_count ?? 0);
    setNote("");
  }, [reservation]);

  const petCount = petDetails.length;
  const hasInvalidPet = petDetails.some((pet) => !pet.name.trim());
  const absentInvalid = absentPetCount < 0 || absentPetCount > petCount;

  const hasWing = Boolean(reservation?.wing_id);
  const hasTutor = Boolean(reservation?.tutor_id);
  const disableSubmit =
    isSubmitting ||
    petCount === 0 ||
    hasInvalidPet ||
    absentInvalid ||
    !hasWing ||
    !hasTutor;

  const handlePetChange = (index: number, updates: Partial<PetForm>) => {
    setPetDetails((current) => {
      const next = [...current];
      next[index] = { ...next[index], ...updates };
      return next;
    });
  };

  const handleAddPet = () => {
    setPetDetails((current) => [...current, { name: "", species: "dog", notes: null }]);
  };

  const handleRemovePet = () => {
    setPetDetails((current) => {
      const next = current.slice(0, Math.max(1, current.length - 1));
      if (absentPetCount > next.length) {
        setAbsentPetCount(next.length);
      }
      return next;
    });
  };

  const absentHelp = useMemo(() => {
    if (!absentPetCount) return null;
    return `${absentPetCount} pet(s) marcado(s) como não compareceu(aram).`;
  }, [absentPetCount]);

  // MUST be called before any early returns (Rules of Hooks)
  const isMobile = useIsMobile();

  if (!reservation) return null;

  // Shared form content
  const formContent = (
    <div className="space-y-4">
      {!hasWing ? (
        <p className="text-xs text-destructive">Defina uma ala antes de editar os pets.</p>
      ) : null}
      {!hasTutor ? (
        <p className="text-xs text-destructive">Não foi possível localizar o tutor desta reserva.</p>
      ) : null}
      <div className="flex items-center justify-between rounded-2xl border border-ink-100 bg-ink-50/50 px-4 py-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-ink-400">Quantidade</p>
          <p className="text-sm font-semibold text-ink-800">{petCount} pet(s)</p>
        </div>
        <div className="inline-flex items-center rounded-full border border-ink-200 bg-white">
          <button
            type="button"
            className="h-11 w-11 md:h-8 md:w-8 text-lg text-ink-500 transition hover:text-ink-900 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 rounded-l-full"
            onClick={handleRemovePet}
            disabled={petCount <= 1}
            aria-label="Diminuir quantidade de pets"
          >
            <span aria-hidden="true">-</span>
          </button>
          <button
            type="button"
            className="h-11 w-11 md:h-8 md:w-8 text-lg text-ink-500 transition hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 rounded-r-full"
            onClick={handleAddPet}
            aria-label="Aumentar quantidade de pets"
          >
            <span aria-hidden="true">+</span>
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {petDetails.map((pet, index) => (
          <div key={`pet-${index}`} className="rounded-2xl border border-ink-100 p-3">
            <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
              <div className="space-y-1">
                <Label htmlFor={`pet-name-${index}`}>Nome do pet {index + 1}</Label>
                <Input
                  id={`pet-name-${index}`}
                  value={pet.name}
                  onChange={(event) => handlePetChange(index, { name: event.target.value })}
                  placeholder={`Nome do pet ${index + 1}`}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`pet-species-${index}`}>Espécie</Label>
                <select
                  id={`pet-species-${index}`}
                  className="w-full rounded-xl border border-ink-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  value={pet.species}
                  onChange={(event) => handlePetChange(index, { species: event.target.value as "dog" | "cat" })}
                >
                  {speciesOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-3 space-y-1">
              <Label htmlFor={`pet-notes-${index}`}>Observações (opcional)</Label>
              <Input
                id={`pet-notes-${index}`}
                value={pet.notes ?? ""}
                onChange={(event) => handlePetChange(index, { notes: event.target.value })}
                placeholder="Alergias, temperamento..."
              />
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-1">
        <Label htmlFor="absent-pets">Pets não comparecidos</Label>
        <Input
          id="absent-pets"
          type="number"
          min={0}
          max={petCount}
          value={absentPetCount}
          onChange={(event) => setAbsentPetCount(Number(event.target.value))}
        />
        {absentInvalid ? (
          <p className="text-xs text-destructive">Informe um valor entre 0 e {petCount}.</p>
        ) : absentHelp ? (
          <p className="text-xs text-ink-500">{absentHelp}</p>
        ) : null}
      </div>

      <div className="space-y-1">
        <Label htmlFor="pets-note">Nota interna (opcional)</Label>
        <Textarea
          id="pets-note"
          rows={3}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Ex.: pet extra confirmado pelo tutor"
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
            petCount,
            petDetails: petDetails.map((pet) => ({
              name: pet.name.trim(),
              species: pet.species,
              notes: pet.notes ?? null,
            })),
            absentPetCount,
            note: note.trim() ? note.trim() : null,
          })
        }
        disabled={disableSubmit}
      >
        {isSubmitting ? "Atualizando..." : "Salvar alterações"}
      </Button>
    </>
  );

  // Mobile: Bottom Drawer
  if (isMobile) {
    return (
      <Drawer open={Boolean(reservation)} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
        <DrawerContent className="max-h-[90vh] rounded-t-3xl flex flex-col">
          <DrawerHeader className="px-6 pt-6 pb-2 shrink-0 text-left">
            <DrawerTitle>Editar pets</DrawerTitle>
            <DrawerDescription>Ajuste os pets desta reserva e registre faltas se necessário.</DrawerDescription>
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
          <DialogTitle>Editar pets</DialogTitle>
          <DialogDescription>Ajuste os pets desta reserva e registre faltas se necessário.</DialogDescription>
        </DialogHeader>
        {formContent}
        <DialogFooter className="gap-2 pt-2">
          {footerContent}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
