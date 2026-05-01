import type { ClientWithPets } from "@/domains/clients";
import { CompactClientCard } from "./CompactClientCard";
import { ClientTable } from "./ClientTable";
import { Users } from "lucide-react";

interface ClientListSectionProps {
    clients: ClientWithPets[];
    isLoading: boolean;
    onOpenDetails: (client: ClientWithPets) => void;
    filterLabel: string;
}

export function ClientListSection({
    clients,
    isLoading,
    onOpenDetails,
    filterLabel,
}: ClientListSectionProps) {
    if (isLoading) {
        return (
            <div className="space-y-4 py-4">
                {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="h-20 w-full animate-pulse rounded-2xl bg-ink-50" />
                ))}
            </div>
        );
    }

    if (clients.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center space-y-3 py-16 text-center text-sm text-ink-500">
                <Users className="h-12 w-12 text-brand-400" aria-hidden="true" />
                <p>
                    Nenhum cliente em&nbsp;
                    <span className="font-semibold text-ink-700">{filterLabel.toLowerCase()}</span>.
                </p>
                <p className="text-xs text-ink-400">
                    Clientes são criados automaticamente a partir de reservas.
                </p>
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
