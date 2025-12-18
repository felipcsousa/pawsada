import { ReservationRecord, ReservationListItem } from "./types";
import { CompactReservationCard } from "./CompactReservationCard";
import { ReservationTable } from "./ReservationTable";
import { ClipboardList } from "lucide-react";

interface ReservationListSectionProps {
    items: ReservationListItem[];
    isLoading: boolean;
    onOpenDetails: (reservation: ReservationRecord) => void;
    filterLabel: string;
}

export function ReservationListSection({
    items,
    isLoading,
    onOpenDetails,
    filterLabel,
}: ReservationListSectionProps) {
    if (isLoading) {
        return (
            <div className="space-y-4 py-4">
                {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="h-20 w-full animate-pulse rounded-2xl bg-ink-50" />
                ))}
            </div>
        );
    }

    if (items.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center space-y-3 py-16 text-center text-sm text-ink-500">
                <ClipboardList className="h-12 w-12 text-brand-400" aria-hidden="true" />
                <p>
                    Nenhum pedido em&nbsp;
                    <span className="font-semibold text-ink-700">{filterLabel.toLowerCase()}</span> para o período
                    selecionado.
                </p>
                <p className="text-xs text-ink-400">Pedidos anteriores continuam disponíveis em relatórios futuros.</p>
            </div>
        );
    }

    // Flatten items for simplicity in this version, handling groups could be more complex
    const flattenedReservations: ReservationRecord[] = [];
    items.forEach(item => {
        if (item.type === "single") {
            flattenedReservations.push(item.reservation);
        } else {
            // In this hybrid simple version, we'll just show the primary or all in the list
            flattenedReservations.push(...item.reservations);
        }
    });

    return (
        <section>
            {/* Mobile: Cards */}
            <div className="flex flex-col gap-3 md:hidden">
                {flattenedReservations.map((res) => (
                    <CompactReservationCard
                        key={res.id}
                        reservation={res}
                        onOpenDetails={() => onOpenDetails(res)}
                    />
                ))}
            </div>

            {/* Desktop: Table */}
            <div className="hidden md:block">
                <ReservationTable
                    reservations={flattenedReservations}
                    onOpenDetails={onOpenDetails}
                />
            </div>
        </section>
    );
}
