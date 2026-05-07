import { useState, useEffect, useRef } from "react";
import { ReservationFilterKey, ReservationFilter } from "./types";
import { RESERVATION_FILTERS } from "./constants";
import { cn } from "@/lib/utils";
import { Search, Filter, X } from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";

interface ReservationFilterSectionProps {
    currentFilter: ReservationFilterKey;
    onFilterChange: (filter: ReservationFilterKey) => void;
    counts: Record<ReservationFilterKey, number>;
    searchTerm: string;
    onSearchChange: (value: string) => void;
}

export function ReservationFilterSection({
    currentFilter,
    onFilterChange,
    counts,
    searchTerm,
    onSearchChange,
}: ReservationFilterSectionProps) {
    const [localSearch, setLocalSearch] = useState(searchTerm);
    const debouncedSearch = useDebounce(localSearch, 300);
    const desktopInputRef = useRef<HTMLInputElement>(null);
    const mobileInputRef = useRef<HTMLInputElement>(null);

    // Sync from parent (e.g. if cleared externally)
    useEffect(() => {
        setLocalSearch(searchTerm);
    }, [searchTerm]);

    // Sync to parent (debounced)
    useEffect(() => {
        if (debouncedSearch !== searchTerm) {
            onSearchChange(debouncedSearch);
        }
    }, [debouncedSearch, searchTerm, onSearchChange]);

    const handleClear = (ref: React.RefObject<HTMLInputElement>) => {
        setLocalSearch("");
        ref.current?.focus();
    };

    return (
        <section className="space-y-4">
            {/* Mobile: Search */}
            <div className="relative w-full md:hidden">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
                <input
                    ref={mobileInputRef}
                    type="search"
                    placeholder="Buscar tutor ou pet..."
                    aria-label="Buscar reservas por tutor ou pet"
                    value={localSearch}
                    onChange={(event) => setLocalSearch(event.target.value)}
                    className="h-11 w-full rounded-lg border border-ink-200 bg-white pl-10 pr-10 text-sm outline-none focus:border-brand-400 focus:ring-1 focus:ring-brand-400 [&::-webkit-search-cancel-button]:hidden"
                />
                {localSearch && (
                    <button
                        onClick={() => handleClear(mobileInputRef)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 rounded-full flex items-center justify-center h-11 w-11 -my-1.5 -mr-2 md:h-8 md:w-8 md:-my-0 md:-mr-0"
                        aria-label="Limpar busca"
                    >
                        <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                )}
            </div>

            {/* Mobile: Underlined Tabs */}
            <div className="flex w-full border-b border-ink-100 md:hidden overflow-x-auto no-scrollbar">
                {RESERVATION_FILTERS.map((filter) => (
                    <button
                        key={filter.key}
                        onClick={() => onFilterChange(filter.key)}
                        aria-pressed={currentFilter === filter.key}
                        className={cn(
                            "relative flex-none px-4 py-3 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 rounded-sm",
                            currentFilter === filter.key
                                ? "text-brand-600 after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:bg-brand-600"
                                : "text-ink-500"
                        )}
                    >
                        {filter.label}
                        {counts[filter.key] > 0 && (
                            <span className={cn(
                                "ml-1.5 rounded-full px-1.5 py-0.5 text-[10px]",
                                currentFilter === filter.key ? "bg-brand-100 text-brand-700" : "bg-ink-100 text-ink-600"
                            )}>
                                {counts[filter.key]}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {/* Desktop: Chips + Search */}
            <div className="hidden items-center justify-between gap-4 md:flex">
                <div className="flex flex-wrap gap-2">
                    {RESERVATION_FILTERS.map((filter) => (
                        <button
                            key={filter.key}
                            onClick={() => onFilterChange(filter.key)}
                            aria-pressed={currentFilter === filter.key}
                            className={cn(
                                "rounded-full border px-4 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2",
                                currentFilter === filter.key
                                    ? "border-brand-600 bg-brand-600 text-white"
                                    : "border-ink-200 bg-white text-ink-600 hover:border-ink-300"
                            )}
                        >
                            {filter.label}
                            <span className={cn(
                                "ml-2 inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[10px]",
                                currentFilter === filter.key ? "bg-white/20 text-white" : "bg-ink-100 text-ink-500"
                            )}>
                                {counts[filter.key]}
                            </span>
                        </button>
                    ))}
                </div>

                <div className="relative flex-1 max-w-xs">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
                    <input
                        ref={desktopInputRef}
                        type="search"
                        placeholder="Buscar tutor ou pet..."
                        aria-label="Buscar reservas por tutor ou pet"
                        value={localSearch}
                        onChange={(event) => setLocalSearch(event.target.value)}
                        className="w-full rounded-full border border-ink-200 bg-white py-2 pl-10 pr-10 text-sm outline-none focus:border-brand-400 focus:ring-1 focus:ring-brand-400 [&::-webkit-search-cancel-button]:hidden"
                    />
                    {localSearch && (
                        <button
                            onClick={() => handleClear(desktopInputRef)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 rounded-full flex items-center justify-center h-8 w-8"
                            aria-label="Limpar busca"
                        >
                            <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                    )}
                </div>
            </div>
        </section>
    );
}
