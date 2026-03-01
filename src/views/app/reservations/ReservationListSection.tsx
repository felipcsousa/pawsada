import { memo, useMemo } from "react";
import type { ReservationRecord } from "./types";
import { ReservationListItem } from "./types";
import { CompactReservationCard } from "./CompactReservationCard";
import { ReservationTable } from "./ReservationTable";
import { ClipboardList } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsMobileNullable } from "@/hooks/use-mobile";

interface ReservationListSectionProps {
    items: ReservationListItem[];
    isLoading: boolean;
    onOpenDetails: (reservation: ReservationRecord) => void;
    filterLabel: string;
}

export const ReservationListSection = memo(function ReservationListSection({
    items,
    isLoading,
    onOpenDetails,
    filterLabel,
}: ReservationListSectionProps) {
    const isMobile = useIsMobileNullable();

    const tableRows = useMemo(() => items.flatMap((item) => {
        if (item.type === "group") {
            return item.reservations.map((reservation, index) => ({
                reservation,
                groupLabel: index === 0 ? `${item.reservations.length} alas` : undefined,
            }));
        }
        return [{ reservation: item.reservation }];
    }), [items]);

    if (isLoading) {
        return (
            <div className="space-y-4 py-4">
                {Array.from({ length: 5 }).map((_, i) => (
                    <Skeleton key={i} className="h-20 w-full rounded-2xl" />
                ))}
            </div>
        );
    }

    if (items.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center space-y-3 py-16 text-center text-sm text-ink-500">
                <ClipboardList className="h-12 w-12 text-brand-400" aria-hidden="true" />
                <p>
                    Nenhuma reserva em&nbsp;
                    <span className="font-semibold text-ink-700">{filterLabel.toLowerCase()}</span> para o período
                    selecionado.
                </p>
                <p className="text-xs text-ink-400">Reservas anteriores continuam disponíveis em relatórios futuros.</p>
            </div>
        );
    }

    return (
        <section>
            {/* Mobile: Cards */}
            {(isMobile === undefined || isMobile) && (
                <div className="flex flex-col gap-3 md:hidden">
                    {/*
                  Performance Note: We pass the handler directly to allow React.memo
                  in CompactReservationCard to work effectively. Do not wrap in inline functions.
                */}
                    {items.map((item) =>
                        item.type === "group" ? (
                            <div key={item.groupId} className="rounded-2xl border border-brand-100 bg-brand-50/30 p-3 space-y-3">
                                <div className="text-xs font-semibold uppercase tracking-wider text-brand-700">
                                    Pedido com {item.reservations.length} alas
                                </div>
                                <div className="space-y-2">
                                    {item.reservations.map((res) => (
                                        <CompactReservationCard
                                            key={res.id}
                                            reservation={res}
                                            onOpenDetails={onOpenDetails}
                                        />
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <CompactReservationCard
                                key={item.reservation.id}
                                reservation={item.reservation}
                                onOpenDetails={onOpenDetails}
                            />
                        ),
                    )}
                </div>
            )}

            {/* Desktop: Table */}
            {(isMobile === undefined || !isMobile) && (
                <div className="hidden md:block">
                    <ReservationTable
                        rows={tableRows}
                        onOpenDetails={onOpenDetails}
                    />
                </div>
            )}
        </section>
    );
});
