import { memo } from "react";
import { ReservationRecord } from "@/domains/reservations";
import { STATUS_META, STAY_STATUS_META } from "./constants";
import { cn } from "@/lib/utils";
import { parseISO, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { ChevronRight } from "lucide-react";

interface CompactReservationCardProps {
    reservation: ReservationRecord;
    onOpenDetails: (reservation: ReservationRecord) => void;
}

export const CompactReservationCard = memo(function CompactReservationCard({ reservation, onOpenDetails }: CompactReservationCardProps) {
    const statusInfo = STATUS_META[reservation.status];
    const stayStatusInfo = STAY_STATUS_META[reservation.stay_status ?? "not_arrived"];
    const checkInDate = parseISO(reservation.check_in_date);
    const petDisplay = reservation.pet_count > 1 ? "Múltiplos pets" : (Array.isArray(reservation.pet_details) ? (reservation.pet_details[0] as { name: string })?.name : "Pet");

    return (
        <button
            type="button"
            onClick={() => onOpenDetails(reservation)}
            className="w-full text-left flex items-center gap-4 rounded-2xl border border-ink-100 bg-white p-3 shadow-sm active:scale-[0.98] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
            aria-label={`Ver detalhes da reserva de ${petDisplay} (${reservation.tutor_name}), check-in dia ${format(checkInDate, "dd 'de' MMMM", { locale: ptBR })}`}
        >
            {/* Date Anchor */}
            <div className="flex flex-col items-center justify-center rounded-lg bg-ink-50 px-3 py-2 text-center min-w-[56px]">
                <span className="text-xs font-bold uppercase text-ink-500">
                    {format(checkInDate, "eee", { locale: ptBR })}
                </span>
                <span className="text-xl font-bold text-ink-900 leading-none">
                    {format(checkInDate, "dd")}
                </span>
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-0.5">
                    <h4 className="font-bold text-ink-900 truncate">Pet: {petDisplay === "Múltiplos pets" ? "Múltiplos" : petDisplay}</h4>
                    <span className="text-[10px] font-semibold text-ink-400">
                        {format(parseISO(reservation.check_in_date), "dd/MM")} - {format(parseISO(reservation.check_out_date), "dd/MM")}
                    </span>
                </div>
                <p className="text-xs text-ink-600 truncate">Dono: {reservation.tutor_name}</p>
                <div className="mt-1.5 flex items-center gap-2">
                    <Badge className={cn("px-1.5 py-0 text-[10px] h-4 font-bold border", statusInfo.badgeClass)}>
                        {statusInfo.label}
                    </Badge>
                    <Badge className={cn("px-1.5 py-0 text-[10px] h-4 font-bold border", stayStatusInfo.badgeClass)}>
                        {stayStatusInfo.label}
                    </Badge>
                </div>
            </div>

            <div className="flex shrink-0 items-center gap-1 text-xs font-semibold text-brand-600">
                <span>Ver detalhes</span>
                <ChevronRight className="h-4 w-4" />
            </div>
        </button>
    );
});
