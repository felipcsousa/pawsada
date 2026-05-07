"use client";

import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ResponsiveSurface } from "@/components/ui/responsive-surface";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";
import { updateClientAction, type UpdateClientInput } from "@/domains/clients/actions";
import { showSuccess, showError } from "@/lib/feedback";
import type { ClientWithPets } from "@/domains/clients";
import { clientKeys } from "@/domains/clients";

interface EditClientDialogProps {
    client: ClientWithPets | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function EditClientDialog({ client, open, onOpenChange }: EditClientDialogProps) {
    return (
        <ResponsiveSurface
            open={open}
            onOpenChange={onOpenChange}
            title="Editar Cliente"
            description="Atualize as informações do tutor. O WhatsApp não pode ser alterado."
            desktopVariant="sheet"
        >
            <EditClientForm client={client} open={open} onOpenChange={onOpenChange} />
        </ResponsiveSurface>
    );
}

function EditClientForm({ client, open, onOpenChange }: { client: ClientWithPets | null; open: boolean; onOpenChange: (open: boolean) => void }) {
    const queryClient = useQueryClient();

    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [notes, setNotes] = useState("");

    useEffect(() => {
        if (open && client) {
            setFullName(client.full_name || "");
            setEmail(client.email || "");
            setNotes(client.notes || "");
        }
    }, [open, client]);

    const updateMutation = useMutation({
        mutationFn: (input: UpdateClientInput) => updateClientAction(input),
        onSuccess: (result) => {
            if (result.success) {
                showSuccess("Cliente atualizado com sucesso!");
                queryClient.invalidateQueries({ queryKey: clientKeys.allByHotel() });
                onOpenChange(false);
            } else {
                showError("Erro ao atualizar cliente", undefined, "Nao foi possivel atualizar os dados do cliente. Tente novamente.");
            }
        },
        onError: (error) => {
            showError("Erro ao atualizar cliente", error);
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
        <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
                <Label htmlFor="editFullName">Nome completo *</Label>
                <Input
                    id="editFullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    minLength={2}
                    autoComplete="name"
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
                    autoComplete="email"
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
                <Button type="submit" className="flex-1" disabled={isSubmitting || !fullName.trim()}>
                    {isSubmitting ? (
                        <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Salvando...
                        </>
                    ) : (
                        "Salvar"
                    )}
                </Button>
            </div>
        </form>
    );
}
