"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription, DrawerFooter } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MaskedInput } from "@/components/ui/masked-input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Dog, Cat, Loader2 } from "lucide-react";
import { createClientAction, type CreateClientInput } from "@/domains/clients/actions";
import { toast } from "sonner";
import { useIsMobile } from "@/hooks/use-mobile";
import { clientKeys } from "@/domains/clients";

type PetDraft = {
    name: string;
    species: "dog" | "cat";
    notes: string;
};

interface NewClientDrawerProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function NewClientDrawer({ open, onOpenChange }: NewClientDrawerProps) {
    const isMobile = useIsMobile();
    const [fullName, setFullName] = useState("");
    const [whatsapp, setWhatsapp] = useState("");
    const [email, setEmail] = useState("");
    const [notes, setNotes] = useState("");
    const [pets, setPets] = useState<PetDraft[]>([]);

    const resetForm = () => {
        setFullName("");
        setWhatsapp("");
        setEmail("");
        setNotes("");
        setPets([]);
    };

    const handleAddPet = () => {
        setPets([...pets, { name: "", species: "dog", notes: "" }]);
    };

    const handleRemovePet = (index: number) => {
        setPets(pets.filter((_, i) => i !== index));
    };

    const handlePetChange = (index: number, field: keyof PetDraft, value: string) => {
        const updated = [...pets];
        updated[index] = { ...updated[index], [field]: value };
        setPets(updated);
    };

    if (isMobile) {
        return (
            <Drawer open={open} onOpenChange={onOpenChange}>
                <DrawerContent className="max-h-[90vh]">
                    <div className="overflow-y-auto px-4 pb-8">
                        <DrawerHeader className="px-0 mb-4">
                            <DrawerTitle>Novo Cliente</DrawerTitle>
                            <DrawerDescription>
                                Cadastre um novo tutor e seus pets.
                            </DrawerDescription>
                        </DrawerHeader>
                        <NewClientForm
                            onOpenChange={onOpenChange}
                            fullName={fullName}
                            setFullName={setFullName}
                            whatsapp={whatsapp}
                            setWhatsapp={setWhatsapp}
                            email={email}
                            setEmail={setEmail}
                            notes={notes}
                            setNotes={setNotes}
                            pets={pets}
                            handleAddPet={handleAddPet}
                            handleRemovePet={handleRemovePet}
                            handlePetChange={handlePetChange}
                            resetForm={resetForm}
                        />
                    </div>
                </DrawerContent>
            </Drawer>
        );
    }

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent className="w-full sm:max-w-md overflow-y-auto">
                <SheetHeader className="mb-6">
                    <SheetTitle>Novo Cliente</SheetTitle>
                    <SheetDescription>
                        Cadastre um novo tutor e seus pets.
                    </SheetDescription>
                </SheetHeader>
                <NewClientForm
                    onOpenChange={onOpenChange}
                    fullName={fullName}
                    setFullName={setFullName}
                    whatsapp={whatsapp}
                    setWhatsapp={setWhatsapp}
                    email={email}
                    setEmail={setEmail}
                    notes={notes}
                    setNotes={setNotes}
                    pets={pets}
                    handleAddPet={handleAddPet}
                    handleRemovePet={handleRemovePet}
                    handlePetChange={handlePetChange}
                    resetForm={resetForm}
                />
            </SheetContent>
        </Sheet>
    );
}

function NewClientForm({
    onOpenChange,
    fullName,
    setFullName,
    whatsapp,
    setWhatsapp,
    email,
    setEmail,
    notes,
    setNotes,
    pets,
    handleAddPet,
    handleRemovePet,
    handlePetChange,
    resetForm,
}: {
    onOpenChange: (open: boolean) => void;
    fullName: string;
    setFullName: (value: string) => void;
    whatsapp: string;
    setWhatsapp: (value: string) => void;
    email: string;
    setEmail: (value: string) => void;
    notes: string;
    setNotes: (value: string) => void;
    pets: PetDraft[];
    handleAddPet: () => void;
    handleRemovePet: (index: number) => void;
    handlePetChange: (index: number, field: keyof PetDraft, value: string) => void;
    resetForm: () => void;
}) {
    const queryClient = useQueryClient();

    const createMutation = useMutation({
        mutationFn: (input: CreateClientInput) => createClientAction(input),
        onSuccess: (result) => {
            if (result.success) {
                if (result.isExisting) {
                    toast.success("Cliente atualizado com sucesso!", {
                        description: "Já existia um cadastro com este WhatsApp. Os dados foram atualizados.",
                    });
                } else {
                    toast.success("Cliente cadastrado com sucesso!");
                }
                queryClient.invalidateQueries({ queryKey: clientKeys.allByHotel() });
                resetForm();
                onOpenChange(false);
            } else {
                toast.error(result.error ?? "Erro ao cadastrar cliente");
            }
        },
        onError: (error) => {
            toast.error(error instanceof Error ? error.message : "Erro ao cadastrar cliente");
        },
    });

    const whatsappDigits = whatsapp.replace(/\D/g, "").length;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (whatsappDigits < 10) {
            toast.error("WhatsApp incompleto.", {
                description: "Informe o número com DDD, ex: (11) 99999-9999.",
            });
            return;
        }

        const hasEmptyNames = pets.some((p) => !p.name.trim());
        if (hasEmptyNames) {
            toast.error("Preencha o nome de todos os pets adicionados.", {
                description: "Pets sem nome serão ignorados. Remova-os ou preencha o nome.",
            });
            return;
        }

        createMutation.mutate({
            fullName,
            whatsapp,
            email: email || undefined,
            notes: notes || undefined,
            pets: pets.length > 0 ? pets : undefined,
        });
    };

    const isSubmitting = createMutation.isPending;

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {/* Client Info */}
            <section className="space-y-4">
                <h3 className="text-sm font-semibold text-ink-700">Dados do Tutor</h3>

                <div className="space-y-2">
                    <Label htmlFor="fullName">Nome completo *</Label>
                    <Input
                        id="fullName"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Ex: Maria Silva"
                        required
                        minLength={2}
                        autoComplete="name"
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="whatsapp">WhatsApp *</Label>
                    <MaskedInput
                        id="whatsapp"
                        mask="phone"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                        required
                        autoComplete="tel"
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="email@exemplo.com"
                        autoComplete="email"
                    />
                </div>

                <div className="space-y-2">
                    <Label htmlFor="notes">Observações</Label>
                    <Textarea
                        id="notes"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Informações adicionais sobre o cliente..."
                        rows={3}
                    />
                </div>
            </section>

            {/* Pets Section */}
            <section className="space-y-4">
                <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-ink-700">Pets</h3>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleAddPet}
                    >
                        <Plus className="h-4 w-4 mr-1" />
                        Adicionar Pet
                    </Button>
                </div>

                {pets.length === 0 && (
                    <p className="text-sm text-ink-400 text-center py-4 border border-dashed border-ink-200 rounded-lg">
                        Nenhum pet adicionado ainda.
                        Você pode adicionar pets agora ou depois.
                    </p>
                )}

                <div className="space-y-4">
                    {pets.map((pet, index) => (
                        <div
                            key={index}
                            className="p-4 border border-ink-100 rounded-xl bg-ink-50/50 space-y-3"
                        >
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    {pet.species === "dog" ? (
                                        <Dog className="h-4 w-4 text-amber-500" />
                                    ) : (
                                        <Cat className="h-4 w-4 text-purple-500" />
                                    )}
                                    <span className="text-sm font-medium text-ink-700">
                                        Pet {index + 1}
                                    </span>
                                </div>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-11 w-11 md:h-7 md:w-7 text-ink-400 hover:text-red-500"
                                    onClick={() => handleRemovePet(index)}
                                    aria-label={`Remover pet ${index + 1}`}
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor={`pet-name-${index}`}>Nome *</Label>
                                    <Input
                                        id={`pet-name-${index}`}
                                        value={pet.name}
                                        onChange={(e) => handlePetChange(index, "name", e.target.value)}
                                        placeholder="Nome do pet"
                                        aria-label={`Nome do pet ${index + 1}`}
                                        className={!pet.name.trim() && pet.notes ? "border-destructive" : ""}
                                    />
                                    {!pet.name.trim() && pet.notes && (
                                        <p className="text-xs text-destructive">Nome obrigatório</p>
                                    )}
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor={`pet-species-${index}`}>Espécie</Label>
                                    <Select
                                        value={pet.species}
                                        onValueChange={(v) => handlePetChange(index, "species", v)}
                                    >
                                        <SelectTrigger id={`pet-species-${index}`} aria-label={`Espécie do pet ${index + 1}`}>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="dog">Cachorro</SelectItem>
                                            <SelectItem value="cat">Gato</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor={`pet-notes-${index}`}>Observações</Label>
                                <Input
                                    id={`pet-notes-${index}`}
                                    value={pet.notes}
                                    onChange={(e) => handlePetChange(index, "notes", e.target.value)}
                                    placeholder="Raça, cor, comportamento..."
                                    aria-label={`Observações do pet ${index + 1}`}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Submit */}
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
                <Button
                    type="submit"
                    className="flex-1"
                    disabled={isSubmitting || !fullName.trim() || whatsappDigits < 10}
                >
                    {isSubmitting ? (
                        <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Salvando...
                        </>
                    ) : (
                        "Cadastrar Cliente"
                    )}
                </Button>
            </div>
        </form>
    );
}
