"use client";

import { useState, useEffect, useRef } from "react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Check, Search, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
    Command,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import type { TutorSearchResult, TutorRecord } from "@/lib/supabase/tutors";
import { searchTutorsAction } from "@/views/app/today/serverActions";

type TutorComboboxProps = {
    value: TutorRecord | null;
    onChange: (tutor: TutorRecord | null) => void;
    onCreateNew: (name: string) => void;
    hotelId: string;
    id?: string;
    required?: boolean;
    "aria-invalid"?: boolean;
};

export function TutorCombobox({
    value,
    onChange,
    onCreateNew,
    hotelId,
    id,
    required,
    "aria-invalid": ariaInvalid,
}: TutorComboboxProps) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<TutorSearchResult[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
    const createNewTriggeredRef = useRef(false);

    // Reset create-new guard when popover opens
    useEffect(() => {
        if (open) {
            createNewTriggeredRef.current = false;
        }
    }, [open]);

    // Debounced search
    useEffect(() => {
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }

        if (query.length < 2 || !hotelId) {
            setResults([]);
            setIsSearching(false);
            return;
        }

        setIsSearching(true);

        debounceTimerRef.current = setTimeout(async () => {
            try {
                const searchResults = await searchTutorsAction(hotelId, query);
                setResults(searchResults);
            } catch (error) {
                console.error("Error searching tutors:", error);
                setResults([]);
            } finally {
                setIsSearching(false);
            }
        }, 300);

        return () => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
        };
    }, [query, hotelId]);

    const handleSelectTutor = (tutor: TutorSearchResult) => {
        onChange(tutor);
        setQuery("");
        setResults([]);
        setOpen(false);
    };

    const handleCreateNew = () => {
        if (createNewTriggeredRef.current) return;
        createNewTriggeredRef.current = true;
        onCreateNew(query);
        setQuery("");
        setResults([]);
        setOpen(false);
    };

    const handleClear = () => {
        onChange(null);
        setQuery("");
        setResults([]);
    };

    const formatLastReservation = (dateString: string | null) => {
        if (!dateString) return "Sem reservas";
        try {
            const date = parseISO(dateString);
            return format(date, "MMM/yy", { locale: ptBR });
        } catch {
            return "Data inválida";
        }
    };

    const showCreateNewOption = query.length >= 2 && results.length === 0 && !isSearching;

    return (
        <div className="space-y-2">
            <Popover open={open} onOpenChange={setOpen}>
                <div className="flex items-center gap-0">
                <PopoverTrigger asChild>
                    <Button
                        id={id}
                        variant="outline"
                        role="combobox"
                        aria-expanded={open}
                        aria-required={required || undefined}
                        aria-invalid={ariaInvalid || undefined}
                        className={cn(
                            "w-full justify-between text-left font-normal flex-1",
                            !value && "text-ink-500",
                            value && "pr-2"
                        )}
                    >
                        {value ? (
                            <span className="truncate">{value.full_name}</span>
                        ) : (
                            <div className="flex items-center gap-2">
                                <Search className="h-4 w-4" />
                                <span>Buscar tutor...</span>
                            </div>
                        )}
                    </Button>
                </PopoverTrigger>
                {value && (
                    <button
                        type="button"
                        aria-label="Limpar tutor selecionado"
                        className="ml-1 shrink-0 rounded-sm p-1 opacity-50 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                        onClick={(e) => {
                            e.stopPropagation();
                            handleClear();
                        }}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                e.stopPropagation();
                                handleClear();
                            }
                        }}
                    >
                        <X className="h-4 w-4" />
                    </button>
                )}
            </div>
                <PopoverContent className="w-full p-0" align="start" portalled={false}>
                    <Command shouldFilter={false}>
                        <CommandInput
                            aria-label="Buscar tutor..."
                            placeholder="Buscar por nome, WhatsApp ou e-mail..."
                            value={query}
                            onValueChange={setQuery}
                        />
                        <CommandList>
                            {isSearching ? (
                                <div className="py-6 text-center text-sm text-ink-500">
                                    Buscando...
                                </div>
                            ) : results.length > 0 ? (
                                <CommandGroup>
                                    {results.map((tutor) => (
                                        <CommandItem
                                            key={tutor.id}
                                            value={tutor.full_name}
                                            keywords={[
                                                tutor.whatsapp,
                                                tutor.email ?? "",
                                                String(tutor.pet_count),
                                            ]}
                                            onSelect={() => handleSelectTutor(tutor)}
                                            className="cursor-pointer"
                                        >
                                            <div className="flex flex-1 flex-col gap-1">
                                                <div className="flex items-center gap-2">
                                                    <Check
                                                        className={cn(
                                                            "h-4 w-4",
                                                            value?.id === tutor.id
                                                                ? "opacity-100"
                                                                : "opacity-0"
                                                        )}
                                                    />
                                                    <span className="font-medium">{tutor.full_name}</span>
                                                </div>
                                                <div className="ml-6 flex items-center gap-2 text-xs text-ink-500">
                                                    <span>{tutor.whatsapp}</span>
                                                    {tutor.email && <span>• {tutor.email}</span>}
                                                </div>
                                                <div className="ml-6 flex items-center gap-2 text-xs text-ink-400">
                                                    <span>{tutor.pet_count} pet(s)</span>
                                                    <span>•</span>
                                                    <span>
                                                        Última: {formatLastReservation(tutor.last_reservation_date)}
                                                    </span>
                                                </div>
                                            </div>
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            ) : query.length >= 2 ? (
                                <>
                                    <div className="py-6 text-center text-sm text-ink-500">
                                        Nenhum tutor encontrado
                                    </div>
                                    {showCreateNewOption && (
                                        <CommandGroup>
                                            <CommandItem
                                                value={query}
                                                onSelect={handleCreateNew}
                                                onClick={handleCreateNew}
                                                className="mt-2 cursor-pointer border-t border-ink-100 bg-brand-50/50"
                                            >
                                                <Plus className="mr-2 h-4 w-4 text-brand-600" />
                                                <span className="text-brand-700">
                                                    Criar novo tutor "{query}"
                                                </span>
                                            </CommandItem>
                                        </CommandGroup>
                                    )}
                                </>
                            ) : (
                                <div className="py-6 text-center text-sm text-ink-500">
                                    Digite pelo menos 2 caracteres para buscar
                                </div>
                            )}
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>
        </div>
    );
}
