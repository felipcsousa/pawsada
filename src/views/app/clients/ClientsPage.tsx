"use client";

import { useMemo, useState, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Users, Search, Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useDebounce } from "@/hooks/useDebounce";
import { fetchHotelByOwner, hotelKeys } from "@/domains/hotels";
import {
    CLIENT_FILTERS,
    clientKeys,
    fetchClients,
    type ClientFilterKey,
    type ClientWithPets,
} from "@/domains/clients";
import { ClientListSection } from "./ClientListSection";
import { ClientDetailsDrawer } from "./ClientDetailsDrawer";
import { ClientFilterSection } from "./ClientFilterSection";
import { NewClientDrawer } from "./NewClientDrawer";

export default function ClientsPage() {
    const { user } = useAuth();
    const [searchQuery, setSearchQuery] = useState("");
    const debouncedSearchQuery = useDebounce(searchQuery, 300);
    const [statusFilter, setStatusFilter] = useState<ClientFilterKey>("all");
    const [selectedClient, setSelectedClient] = useState<ClientWithPets | null>(null);
    const [isNewDrawerOpen, setIsNewDrawerOpen] = useState(false);

    const desktopInputRef = useRef<HTMLInputElement>(null);
    const mobileInputRef = useRef<HTMLInputElement>(null);

    const handleClear = (ref: React.RefObject<HTMLInputElement>) => {
        setSearchQuery("");
        ref.current?.focus();
    };

    const { data: hotel, isLoading: loadingHotel } = useQuery({
        queryKey: hotelKeys.byOwner(user?.id),
        queryFn: () => fetchHotelByOwner(user!.id),
        enabled: Boolean(user?.id),
    });

    const {
        data: clients = [],
        isLoading: loadingClients,
    } = useQuery({
        queryKey: clientKeys.byHotelAndSearch(hotel?.id, debouncedSearchQuery),
        queryFn: () =>
            fetchClients({
                hotelId: hotel!.id,
                searchQuery: debouncedSearchQuery,
            }),
        enabled: Boolean(hotel?.id),
    });

    const filteredClients = useMemo(() => {
        switch (statusFilter) {
            case "with_pets":
                return clients.filter((c) => c.pets.length > 0);
            case "recent": {
                // For now, show clients with last_seen_at in the last 30 days
                const thirtyDaysAgo = new Date();
                thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
                return clients.filter((c) => {
                    if (!c.last_seen_at) return false;
                    return new Date(c.last_seen_at) >= thirtyDaysAgo;
                });
            }
            default:
                return clients;
        }
    }, [clients, statusFilter]);

    const filterCounts = useMemo(() => {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        // ⚡ Bolt Optimization: Consolidate multiple O(N) .filter().length passes into a single .reduce()
        // Impact: Reduces time complexity from O(K*N) to O(N) and prevents intermediate array allocations
        return clients.reduce(
            (acc, client) => {
                if (client.pets.length > 0) acc.with_pets++;
                if (client.last_seen_at && new Date(client.last_seen_at) >= thirtyDaysAgo) acc.recent++;
                return acc;
            },
            { all: clients.length, with_pets: 0, recent: 0 }
        );
    }, [clients]);

    const isLoading = loadingHotel || loadingClients;

    return (
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pb-24 pt-6 md:pb-10 lg:px-8 lg:py-10">
            <header className="flex flex-col gap-1">
                <div className="flex items-center gap-2 text-ink-500 text-xs font-medium uppercase tracking-wider">
                    <Users className="h-3.5 w-3.5 text-brand-500" aria-hidden="true" />
                    Gestão de clientes
                </div>
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                        <h1 className="text-3xl font-bold text-ink-900 tracking-tight">Clientes</h1>
                        <p className="text-sm text-ink-500 mt-0.5">Tutores cadastrados e seus pets.</p>
                    </div>
                    {/* Search - Desktop */}
                    <div className="hidden md:flex items-center gap-2">
                        <div className="relative w-64">
                            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
                            <Input
                                ref={desktopInputRef}
                                type="search"
                                aria-label="Buscar clientes"
                                placeholder="Buscar por nome, telefone..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-9 pr-9 h-9 text-sm [&::-webkit-search-cancel-button]:hidden"
                            />
                            {searchQuery && (
                                <button
                                    onClick={() => handleClear(desktopInputRef)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 rounded-full flex items-center justify-center h-8 w-8"
                                    aria-label="Limpar busca"
                                >
                                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                            )}
                        </div>
                        <Button onClick={() => setIsNewDrawerOpen(true)}>
                            <Plus className="h-4 w-4 mr-1.5" />
                            Novo Cliente
                        </Button>
                    </div>
                </div>
            </header>

            {/* Search - Mobile */}
            <div className="md:hidden space-y-3">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
                    <Input
                        ref={mobileInputRef}
                        type="search"
                        aria-label="Buscar clientes"
                        placeholder="Buscar por nome, telefone..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-9 pr-9 h-11 md:h-10 text-sm [&::-webkit-search-cancel-button]:hidden"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => handleClear(mobileInputRef)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 rounded-full flex items-center justify-center h-11 w-11 -my-1.5 -mr-2 md:h-8 md:w-8 md:-my-0 md:-mr-0"
                            aria-label="Limpar busca"
                        >
                            <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                    )}
                </div>
                <Button className="w-full" onClick={() => setIsNewDrawerOpen(true)}>
                    <Plus className="h-4 w-4 mr-1.5" />
                    Novo Cliente
                </Button>
            </div>

            <ClientFilterSection
                currentFilter={statusFilter}
                onFilterChange={setStatusFilter}
                counts={filterCounts}
            />

            <ClientListSection
                clients={filteredClients}
                isLoading={isLoading}
                onOpenDetails={setSelectedClient}
                filterLabel={CLIENT_FILTERS.find((f) => f.key === statusFilter)?.label ?? "Todos"}
                hasActiveFilters={debouncedSearchQuery.trim() !== "" || statusFilter !== "all"}
                onCreateClient={() => setIsNewDrawerOpen(true)}
            />

            <ClientDetailsDrawer
                client={selectedClient}
                hotelId={hotel?.id}
                onClose={() => setSelectedClient(null)}
            />

            <NewClientDrawer
                open={isNewDrawerOpen}
                onOpenChange={setIsNewDrawerOpen}
            />
        </main>
    );
}
