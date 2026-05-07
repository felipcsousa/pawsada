"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Phone, Mail, MessageCircle, Dog, Cat, Calendar, X, Pencil, Plus } from "lucide-react";
import type { ClientWithPets, Pet } from "@/domains/clients";
import { fetchReservations, ReservationRecord } from "@/domains/reservations";
import { clientKeys } from "@/domains/clients";
import { EditClientDialog } from "./EditClientDialog";
import { PetFormDialog } from "./PetFormDialog";
import { useIsMobile } from "@/hooks/use-mobile";

interface ClientDetailsDrawerProps {
    client: ClientWithPets | null;
    hotelId?: string;
    onClose: () => void;
}

export function ClientDetailsDrawer({ client, hotelId, onClose }: ClientDetailsDrawerProps) {
    const isMobile = useIsMobile();
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [isPetDialogOpen, setIsPetDialogOpen] = useState(false);
    const [selectedPet, setSelectedPet] = useState<Pet | null>(null);

    const handleEditPet = (pet: Pet) => {
        setSelectedPet(pet);
        setIsPetDialogOpen(true);
    };

    const handleAddPet = () => {
        setSelectedPet(null);
        setIsPetDialogOpen(true);
    };

    if (!client) {
        return null;
    }

    const content = (
        <ClientDetailsContent
            client={client}
            hotelId={hotelId}
            onClose={onClose}
            onEditClient={() => setIsEditDialogOpen(true)}
            onAddPet={handleAddPet}
            onEditPet={handleEditPet}
        />
    );

    return (
        <>
            {isMobile ? (
                <Drawer open={Boolean(client)} onOpenChange={(open) => !open && onClose()}>
                    <DrawerContent className="max-h-[90vh]" aria-describedby={undefined}>
                        <DrawerHeader className="sr-only">
                            <DrawerTitle>{client.full_name}</DrawerTitle>
                            <DrawerDescription>Detalhes do cliente</DrawerDescription>
                        </DrawerHeader>
                        <div className="overflow-y-auto pb-8">
                            {content}
                        </div>
                    </DrawerContent>
                </Drawer>
            ) : (
                <Sheet open={Boolean(client)} onOpenChange={(open) => !open && onClose()}>
                    <SheetContent className="w-full sm:max-w-md overflow-y-auto p-0" aria-describedby={undefined}>
                        <SheetHeader className="sr-only">
                            <SheetTitle>{client.full_name}</SheetTitle>
                            <SheetDescription>Detalhes do cliente</SheetDescription>
                        </SheetHeader>
                        {content}
                    </SheetContent>
                </Sheet>
            )}

            <EditClientDialog
                client={client}
                open={isEditDialogOpen}
                onOpenChange={setIsEditDialogOpen}
            />

            <PetFormDialog
                tutorId={client.id}
                pet={selectedPet}
                open={isPetDialogOpen}
                onOpenChange={setIsPetDialogOpen}
            />
        </>
    );
}

interface ClientDetailsContentProps {
    client: ClientWithPets;
    hotelId?: string;
    onClose: () => void;
    onEditClient: () => void;
    onAddPet: () => void;
    onEditPet: (pet: Pet) => void;
}

function ClientDetailsContent({
    client,
    hotelId,
    onClose,
    onEditClient,
    onAddPet,
    onEditPet,
}: ClientDetailsContentProps) {
    const { data: reservations = [] } = useQuery({
        queryKey: clientKeys.reservationsByTutor(hotelId!, client.id),
        queryFn: () =>
            fetchReservations({
                hotelId: hotelId!,
                tutorId: client.id,
            }),
        enabled: Boolean(hotelId && client.id),
    });

    const initials = client.full_name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

    const handleWhatsApp = () => {
        const phone = client.whatsapp.replace(/\D/g, "");
        window.open(`https://wa.me/${phone}`, "_blank");
    };

    const handleCall = () => {
        window.open(`tel:${client.whatsapp}`, "_self");
    };

    const handleEmail = () => {
        if (client.email) {
            window.open(`mailto:${client.email}`, "_self");
        }
    };

    return (
        <div className="flex flex-col">
            {/* Header */}
            <div className="sticky top-0 z-10 bg-white border-b border-ink-100 pb-2">
                <div className="p-4">
                    <div className="flex items-start gap-4">
                        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-brand-100 to-brand-200 text-brand-700 font-bold text-lg shrink-0">
                            {initials}
                        </div>
                        <div className="flex-1 min-w-0">
                            <h2 className="text-xl font-bold text-ink-900 truncate">
                                {client.full_name}
                            </h2>
                            <p className="text-sm text-ink-500">
                                {client.pets.length} pet{client.pets.length !== 1 ? "s" : ""} • {reservations.length} reserva{reservations.length !== 1 ? "s" : ""}
                            </p>
                        </div>
                        <Button variant="ghost" size="icon" className="shrink-0" onClick={onClose} aria-label="Fechar detalhes do cliente">
                            <X className="h-5 w-5" />
                        </Button>
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 px-4 pb-2">
                    <Button variant="outline" size="sm" className="flex-1" onClick={handleWhatsApp}>
                        <MessageCircle className="h-4 w-4 mr-2 text-green-600" />
                        WhatsApp
                    </Button>
                    <Button variant="outline" size="sm" className="flex-1" onClick={handleCall}>
                        <Phone className="h-4 w-4 mr-2" />
                        Ligar
                    </Button>
                    {client.email && (
                        <Button variant="outline" size="sm" className="flex-1" onClick={handleEmail}>
                            <Mail className="h-4 w-4 mr-2" />
                            Email
                        </Button>
                    )}
                </div>
            </div>

            {/* Content */}
            <div className="p-4 space-y-6">
                {/* Contact Info */}
                <section>
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-xs font-semibold text-ink-500 uppercase tracking-wider">
                            Informações de Contato
                        </h3>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs"
                            onClick={onEditClient}
                        >
                            <Pencil className="h-3 w-3 mr-1" />
                            Editar
                        </Button>
                    </div>
                    <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-3">
                            <Phone className="h-4 w-4 text-ink-400" />
                            <span className="text-ink-800">{client.whatsapp}</span>
                        </div>
                        {client.email && (
                            <div className="flex items-center gap-3">
                                <Mail className="h-4 w-4 text-ink-400" />
                                <span className="text-ink-800">{client.email}</span>
                            </div>
                        )}
                    </div>
                </section>

                <Separator />

                {/* Pets */}
                <section>
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-xs font-semibold text-ink-500 uppercase tracking-wider">
                            Pets ({client.pets.length})
                        </h3>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs"
                            onClick={onAddPet}
                        >
                            <Plus className="h-3 w-3 mr-1" />
                            Adicionar
                        </Button>
                    </div>
                    {client.pets.length > 0 ? (
                        <div className="space-y-3">
                            {client.pets.map((pet) => (
                                <PetCard
                                    key={pet.id}
                                    pet={pet}
                                    onEdit={() => onEditPet(pet)}
                                />
                            ))}
                        </div>
                    ) : (
                        <p className="text-sm text-ink-400 italic">Nenhum pet cadastrado.</p>
                    )}
                </section>

                <Separator />

                {/* Reservation History */}
                <section>
                    <h3 className="text-xs font-semibold text-ink-500 uppercase tracking-wider mb-3">
                        Histórico de Reservas ({reservations.length})
                    </h3>
                    {reservations.length > 0 ? (
                        <div className="space-y-3">
                            {reservations.slice(0, 5).map((res) => (
                                <ReservationMiniCard key={res.id} reservation={res} />
                            ))}
                            {reservations.length > 5 && (
                                <p className="text-xs text-ink-400 text-center">
                                    + {reservations.length - 5} reservas anteriores
                                </p>
                            )}
                        </div>
                    ) : (
                        <p className="text-sm text-ink-400 italic">Nenhuma reserva registrada.</p>
                    )}
                </section>

                {/* Notes */}
                {client.notes && (
                    <>
                        <Separator />
                        <section>
                            <h3 className="text-xs font-semibold text-ink-500 uppercase tracking-wider mb-3">
                                Observações
                            </h3>
                            <p className="text-sm text-ink-700 whitespace-pre-wrap">{client.notes}</p>
                        </section>
                    </>
                )}
            </div>
        </div>
    );
}

function PetCard({ pet, onEdit }: { pet: Pet; onEdit: () => void }) {
    const Icon = pet.species === "dog" ? Dog : Cat;
    const iconColor = pet.species === "dog" ? "text-amber-500" : "text-purple-500";

    return (
        <div className="flex items-center gap-3 p-3 rounded-xl border border-ink-100 bg-ink-50/50 group">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white border border-ink-100">
                <Icon className={`h-5 w-5 ${iconColor}`} />
            </div>
            <div className="flex-1 min-w-0">
                <p className="font-semibold text-ink-900">{pet.name}</p>
                <p className="text-xs text-ink-500">
                    {pet.breed ?? (pet.species === "dog" ? "Cachorro" : "Gato")}
                    {pet.color && ` • ${pet.color}`}
                </p>
            </div>
            <Button
                variant="ghost"
                size="icon"
                className="h-11 w-11 opacity-100 md:h-8 md:w-8 md:opacity-0 md:group-hover:opacity-100 transition-opacity"
                onClick={onEdit}
                aria-label={`Editar ${pet.name}`}
            >
                <Pencil className="h-3.5 w-3.5 text-ink-400" />
            </Button>
        </div>
    );
}

function ReservationMiniCard({ reservation }: { reservation: ReservationRecord }) {
    const checkIn = new Date(reservation.check_in_date);
    const checkOut = new Date(reservation.check_out_date);

    const statusColors: Record<string, string> = {
        confirmed: "bg-emerald-100 text-emerald-700",
        pending_owner_confirmation: "bg-amber-100 text-amber-700",
        owner_contacted: "bg-blue-100 text-blue-700",
        declined: "bg-red-100 text-red-700",
        cancelled: "bg-ink-100 text-ink-600",
    };

    const statusLabels: Record<string, string> = {
        confirmed: "Confirmada",
        pending_owner_confirmation: "Pendente",
        owner_contacted: "Contatado",
        declined: "Recusada",
        cancelled: "Cancelada",
    };

    return (
        <div className="flex items-center gap-3 p-3 rounded-xl border border-ink-100 bg-white">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-50">
                <Calendar className="h-5 w-5 text-ink-500" />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-ink-800">
                    {checkIn.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })} -{" "}
                    {checkOut.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
                </p>
                <p className="text-xs text-ink-500">{reservation.pet_count} pet{reservation.pet_count !== 1 ? "s" : ""}</p>
            </div>
            <Badge className={`text-xs ${statusColors[reservation.status] ?? "bg-ink-100 text-ink-600"}`}>
                {statusLabels[reservation.status] ?? reservation.status}
            </Badge>
        </div>
    );
}
