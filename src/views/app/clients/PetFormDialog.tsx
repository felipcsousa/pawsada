"use client";

import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import {
    addPetToClientAction,
    updatePetAction,
    AddPetInput,
    UpdatePetInput,
} from "../../../../app/(app)/(protected)/clients/actions";
import { toast } from "sonner";
import { Pet } from "./types";

interface PetFormDialogProps {
    tutorId: string;
    pet?: Pet | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function PetFormDialog({ tutorId, pet, open, onOpenChange }: PetFormDialogProps) {
    const queryClient = useQueryClient();
    const isEditing = Boolean(pet);

    const [name, setName] = useState("");
    const [species, setSpecies] = useState<"dog" | "cat">("dog");
    const [notes, setNotes] = useState("");

    useEffect(() => {
        if (pet) {
            setName(pet.name || "");
            setSpecies(pet.species || "dog");
            setNotes(pet.notes || "");
        } else {
            setName("");
            setSpecies("dog");
            setNotes("");
        }
    }, [pet, open]);

    const addMutation = useMutation({
        mutationFn: (input: AddPetInput) => addPetToClientAction(input),
        onSuccess: (result) => {
            if (result.success) {
                toast.success("Pet adicionado com sucesso!");
                queryClient.invalidateQueries({ queryKey: ["hotel:clients"] });
                onOpenChange(false);
            } else {
                toast.error(result.error ?? "Erro ao adicionar pet");
            }
        },
        onError: (error) => {
            toast.error(error instanceof Error ? error.message : "Erro ao adicionar pet");
        },
    });

    const updateMutation = useMutation({
        mutationFn: (input: UpdatePetInput) => updatePetAction(input),
        onSuccess: (result) => {
            if (result.success) {
                toast.success("Pet atualizado com sucesso!");
                queryClient.invalidateQueries({ queryKey: ["hotel:clients"] });
                onOpenChange(false);
            } else {
                toast.error(result.error ?? "Erro ao atualizar pet");
            }
        },
        onError: (error) => {
            toast.error(error instanceof Error ? error.message : "Erro ao atualizar pet");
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
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{isEditing ? "Editar Pet" : "Adicionar Pet"}</DialogTitle>
                    <DialogDescription>
                        {isEditing
                            ? "Atualize as informações do pet."
                            : "Adicione um novo pet para este tutor."}
                    </DialogDescription>
                </DialogHeader>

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

                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={isSubmitting}
                        >
                            Cancelar
                        </Button>
                        <Button type="submit" disabled={isSubmitting || !name.trim()}>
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
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
