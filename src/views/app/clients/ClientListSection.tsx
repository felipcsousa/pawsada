import type { ClientWithPets } from "@/domains/clients";
import { CompactClientCard } from "./CompactClientCard";
import { ClientTable } from "./ClientTable";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, SearchX } from "lucide-react";

interface ClientListSectionProps {
    clients: ClientWithPets[];
    isLoading: boolean;
    onOpenDetails: (client: ClientWithPets) => void;
    filterLabel: string;
    hasActiveFilters?: boolean;
    onCreateClient?: () => void;
}

export function ClientListSection({
    clients,
    isLoading,
    onOpenDetails,
    filterLabel,
    hasActiveFilters = false,
    onCreateClient,
}: ClientListSectionProps) {
    if (isLoading) {
        return (
            <div className="space-y-4 py-4">
                {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-20 w-full rounded-2xl" />
                ))}
            </div>
        );
    }

    if (clients.length === 0) {
        if (hasActiveFilters) {
            return (
                <div className="flex flex-col items-center justify-center space-y-3 py-16 text-center text-sm text-ink-500">
                    <SearchX className="h-12 w-12 text-ink-300" aria-hidden="true" />
                    <p className="font-medium text-ink-600">
                        Nenhum cliente encontrado em{" "}
                        <span className="font-semibold text-ink-700">{filterLabel.toLowerCase()}</span>.
                    </p>
                    <p className="text-xs text-ink-400">
                        Tente ajustar os filtros ou a busca.
                    </p>
                </div>
            );
        }

        return (
            <div className="flex flex-col items-center justify-center space-y-3 py-16 text-center text-sm text-ink-500">
                <Users className="h-12 w-12 text-brand-400" aria-hidden="true" />
                <p className="font-medium text-ink-600">
                    Nenhum cliente cadastrado ainda.
                </p>
                <p className="text-xs text-ink-400">
                    Você pode criar clientes manualmente ou eles serão criados automaticamente a partir de reservas.
                </p>
                {onCreateClient && (
                    <Button onClick={onCreateClient} className="mt-2">
                        Criar cliente
                    </Button>
                )}
            </div>
        );
    }

    return (
        <section>
            {/* Mobile: Cards */}
            <div className="flex flex-col gap-3 md:hidden">
                {clients.map((client) => (
                    <CompactClientCard
                        key={client.id}
                        client={client}
                        onOpenDetails={() => onOpenDetails(client)}
                    />
                ))}
            </div>

            {/* Desktop: Table */}
            <div className="hidden md:block">
                <ClientTable clients={clients} onOpenDetails={onOpenDetails} />
            </div>
        </section>
    );
}
