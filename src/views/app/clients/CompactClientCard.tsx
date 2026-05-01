import type { ClientWithPets } from "@/domains/clients";
import { cn } from "@/lib/utils";
import { ChevronRight, Dog, Cat } from "lucide-react";

interface CompactClientCardProps {
    client: ClientWithPets;
    onOpenDetails: () => void;
}

export function CompactClientCard({ client, onOpenDetails }: CompactClientCardProps) {
    const initials = client.full_name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

    const petCount = client.pets.length;
    const hasDogs = client.pets.some((p) => p.species === "dog");
    const hasCats = client.pets.some((p) => p.species === "cat");

    return (
        <button
            type="button"
            onClick={onOpenDetails}
            className="w-full text-left flex items-center gap-4 rounded-2xl border border-ink-100 bg-white p-3 shadow-sm active:scale-[0.98] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
            aria-label={`Ver detalhes do cliente ${client.full_name}, ${petCount} pet${petCount !== 1 ? 's' : ''}`}
        >
            {/* Avatar */}
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-brand-100 to-brand-200 text-brand-700 font-bold text-sm shrink-0">
                {initials}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-0.5">
                    <h4 className="font-bold text-ink-900 truncate">{client.full_name}</h4>
                </div>
                <p className="text-xs text-ink-500 truncate">{client.whatsapp}</p>
                <div className="mt-1.5 flex items-center gap-2">
                    {petCount > 0 ? (
                        <span className="flex items-center gap-1 text-xs text-ink-600">
                            {hasDogs && <Dog className="h-3.5 w-3.5 text-amber-500" />}
                            {hasCats && <Cat className="h-3.5 w-3.5 text-purple-500" />}
                            <span className="font-medium">{petCount} pet{petCount > 1 ? "s" : ""}</span>
                        </span>
                    ) : (
                        <span className="text-xs text-ink-400 italic">Sem pets cadastrados</span>
                    )}
                </div>
            </div>

            <ChevronRight className="h-4 w-4 text-ink-300" />
        </button>
    );
}
