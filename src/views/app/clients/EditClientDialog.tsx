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
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";
import { updateClientAction, UpdateClientInput } from "../../../../app/(app)/(protected)/clients/actions";
import { toast } from "sonner";
import { ClientWithPets } from "./types";

interface EditClientDialogProps {
    client: ClientWithPets | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function EditClientDialog({ client, open, onOpenChange }: EditClientDialogProps) {
    const queryClient = useQueryClient();

    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [notes, setNotes] = useState("");

    useEffect(() => {
        if (client) {
            setFullName(client.full_name || "");
            setEmail(client.email || "");
            setNotes(client.notes || "");
        }
    }, [client]);

    const updateMutation = useMutation({
        mutationFn: (input: UpdateClientInput) => updateClientAction(input),
        onSuccess: (result) => {
            if (result.success) {
                toast.success("Cliente atualizado com sucesso!");
                queryClient.invalidateQueries({ queryKey: ["hotel:clients"] });
                onOpenChange(false);
            } else {
                toast.error(result.error ?? "Erro ao atualizar cliente");
            }
        },
        onError: (error) => {
            toast.error(error instanceof Error ? error.message : "Erro ao atualizar cliente");
        },
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!client) return;

        updateMutation.mutate({
            tutorId: client.id,
            fullName,
            email: email || null,
            notes: notes || null,
        });
    };

    const isSubmitting = updateMutation.isPending;

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Editar Cliente</DialogTitle>
                    <DialogDescription>
                        Atualize as informações do tutor. O WhatsApp não pode ser alterado.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="editFullName">Nome completo *</Label>
                        <Input
                            id="editFullName"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            required
                            minLength={2}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="editWhatsapp">WhatsApp</Label>
                        <Input
                            id="editWhatsapp"
                            value={client?.whatsapp || ""}
                            disabled
                            className="bg-ink-50 text-ink-500"
                        />
                        <p className="text-xs text-ink-400">
                            O WhatsApp é usado como identificador e não pode ser alterado.
                        </p>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="editEmail">Email</Label>
                        <Input
                            id="editEmail"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="editNotes">Observações</Label>
                        <Textarea
                            id="editNotes"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            rows={3}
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
                        <Button type="submit" disabled={isSubmitting || !fullName.trim()}>
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    Salvando...
                                </>
                            ) : (
                                "Salvar"
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
