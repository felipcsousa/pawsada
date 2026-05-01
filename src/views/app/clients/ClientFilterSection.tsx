import { CLIENT_FILTERS, type ClientFilterKey } from "@/domains/clients";
import { cn } from "@/lib/utils";

interface ClientFilterSectionProps {
    currentFilter: ClientFilterKey;
    onFilterChange: (filter: ClientFilterKey) => void;
    counts: Record<ClientFilterKey, number>;
}

export function ClientFilterSection({
    currentFilter,
    onFilterChange,
    counts,
}: ClientFilterSectionProps) {
    return (
        <nav className="flex gap-1 border-b border-ink-100">
            {CLIENT_FILTERS.map((filter) => {
                const isActive = currentFilter === filter.key;
                return (
                    <button
                        key={filter.key}
                        type="button"
                        onClick={() => onFilterChange(filter.key)}
                        aria-pressed={isActive}
                        className={cn(
                            "relative rounded-sm px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2",
                            isActive
                                ? "text-brand-600"
                                : "text-ink-500 hover:text-ink-700"
                        )}
                    >
                        {filter.label}
                        <span
                            className={cn(
                                "ml-1.5 text-xs tabular-nums",
                                isActive ? "text-brand-500" : "text-ink-400"
                            )}
                        >
                            {counts[filter.key]}
                        </span>
                        {isActive && (
                            <span className="absolute inset-x-0 -bottom-px h-0.5 bg-brand-500 rounded-full" />
                        )}
                    </button>
                );
            })}
        </nav>
    );
}
