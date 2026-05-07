"use client";

import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ResponsiveSurface } from "@/components/ui/responsive-surface";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import {
    addPetToClientAction,
    type AddPetInput,
    updatePetAction,
    type UpdatePetInput,
} from "@/domains/clients/actions";
import { showSuccess, showError } from "@/lib/feedback";
import type { Pet } from "@/domains/clients";
import { clientKeys } from "@/domains/clients";

interface PetFormDialogProps {
    tutorId: string;
    pet?: Pet | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function PetFormDialog({ tutorId, pet, open, onOpenChange }: PetFormDialogProps) {
    const isEditing = Boolean(pet);

    return (
        <ResponsiveSurface
            open={open}
            onOpenChange={onOpenChange}
            title={isEditing ? "Editar Pet" : "Adicionar Pet"}
            description={
                isEditing
                    ? "Atualize as informações do pet."
                    : "Adicione um novo pet para este tutor."
            }
            desktopVariant="sheet"
        >
            <PetForm tutorId={tutorId} pet={pet} open={open} onOpenChange={onOpenChange} />
        </ResponsiveSurface>
    );
}

function PetForm({ tutorId, pet, open, onOpenChange }: { tutorId: string; pet?: Pet | null; open: boolean; onOpenChange: (open: boolean) => void }) {
    const queryClient = useQueryClient();
    const isEditing = Boolean(pet);

    const [name, setName] = useState("");
    const [species, setSpecies] = useState<"dog" | "cat">("dog");
    const [notes, setNotes] = useState("");

    useEffect(() => {
        if (open) {
            if (pet) {
                setName(pet.name || "");
                setSpecies((pet.species as "dog" | "cat") || "dog");
                setNotes(pet.notes || "");
            } else {
                setName("");
                setSpecies("dog");
                setNotes("");
            }
        }
    }, [open, pet]);

    const addMutation = useMutation({
        mutationFn: (input: AddPetInput) => addPetToClientAction(input),
        onSuccess: (result) => {
            if (result.success) {
                showSuccess("Pet adicionado com sucesso!");
                queryClient.invalidateQueries({ queryKey: clientKeys.allByHotel() });
                onOpenChange(false);
            } else {
                showError("Erro ao adicionar pet", undefined, "Nao foi possivel adicionar o pet. Tente novamente.");
            }
        },
        onError: (error) => {
            showError("Erro ao adicionar pet", error);
        },
    });

    const updateMutation = useMutation({
        mutationFn: (input: UpdatePetInput) => updatePetAction(input),
        onSuccess: (result) => {
            if (result.success) {
                showSuccess("Pet atualizado com sucesso!");
                queryClient.invalidateQueries({ queryKey: clientKeys.allByHotel() });
                onOpenChange(false);
            } else {
                showError("Erro ao atualizar pet", undefined, "Nao foi possivel atualizar os dados do pet. Tente novamente.");
            }
        },
        onError: (error) => {
            showError("Erro ao atualizar pet", error);
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (isEditing && pet) {
            updateMutation.mutate({
                petId: pet.id,
                name,
                notes: notes || null,
            });
        } else {
            addMutation.mutate({
                tutorId,
                name,
                species,
                notes: notes || undefined,
            });
        }
    };

    const isSubmitting = addMutation.isPending || updateMutation.isPending;

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="petName">Nome *</Label>
                <Input
                    id="petName"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nome do pet"
                    required
                />
            </div>

            <div className="space-y-2">
                <Label htmlFor="petSpecies">Espécie</Label>
                <Select
                    value={species}
                    onValueChange={(v: "dog" | "cat") => setSpecies(v)}
                    disabled={isEditing}
                >
                    <SelectTrigger id="petSpecies">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="dog">Cachorro</SelectItem>
                        <SelectItem value="cat">Gato</SelectItem>
                    </SelectContent>
                </Select>
                {isEditing && (
                    <p className="text-xs text-ink-400">
                        A espécie não pode ser alterada.
                    </p>
                )}
            </div>

            <div className="space-y-2">
                <Label htmlFor="petNotes">Observações</Label>
                <Input
                    id="petNotes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Raça, cor, comportamento..."
                />
            </div>

            <div className="flex gap-3 pt-4 border-t border-ink-100">
                <Button
                    type="button"
                    variant="outline"
                    className="flex-1"
                    onClick={() => onOpenChange(false)}
                    disabled={isSubmitting}
                >
                    Cancelar
                </Button>
                <Button type="submit" className="flex-1" disabled={isSubmitting || !name.trim()}>
                    {isSubmitting ? (
                        <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Salvando...
                        </>
                    ) : isEditing ? (
                        "Salvar"
                    ) : (
                        "Adicionar"
                    )}
                </Button>
            </div>
        </form>
    );
}
