import { memo } from "react";
import { ReservationRecord } from "@/domains/reservations";
import { STATUS_META, SOURCE_LABEL, STAY_STATUS_META } from "./constants";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, ExternalLink } from "lucide-react";

type ReservationTableRow = {
    reservation: ReservationRecord;
    groupLabel?: string;
};

interface ReservationTableProps {
    rows: ReservationTableRow[];
    onOpenDetails: (reservation: ReservationRecord) => void;
}

export const ReservationTable = memo(function ReservationTable({ rows, onOpenDetails }: ReservationTableProps) {
    return (
        <div className="overflow-hidden rounded-3xl border border-ink-100 bg-white">
            <table className="w-full text-left text-sm">
                <thead className="border-b border-ink-100 bg-ink-50/50 text-xs font-semibold uppercase tracking-wider text-ink-500">
                    <tr>
                        <th className="px-6 py-4">Data Check-in</th>
                        <th className="px-6 py-4">Tutor / Pet</th>
                        <th className="px-6 py-4">Período</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4">Origem</th>
                        <th className="px-6 py-4 text-right">Ações</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-ink-100">
                    {rows.map(({ reservation: res, groupLabel }) => {
                        const statusInfo = STATUS_META[res.status];
                        const stayStatusInfo = STAY_STATUS_META[res.stay_status ?? "not_arrived"];
                        const checkInDate = parseISO(res.check_in_date);
                        const checkOutDate = parseISO(res.check_out_date);

                        return (
                            <tr
                                key={res.id}
                                className="group hover:bg-brand-50/30 transition-colors"
                            >
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-10 w-10 flex-col items-center justify-center rounded-lg bg-white border border-ink-100 text-center shadow-sm">
                                            <span className="text-[10px] font-bold uppercase text-ink-400">
                                                {format(checkInDate, "eee", { locale: ptBR })}
                                            </span>
                                            <span className="text-sm font-bold text-ink-900 leading-none">
                                                {format(checkInDate, "dd")}
                                            </span>
                                        </div>
                                        <div className="text-xs text-ink-500">
                                            {format(checkInDate, "MMMM", { locale: ptBR })}
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="font-semibold text-ink-900">{res.tutor_name}</div>
                                    <div className="text-xs text-ink-500">
                                        {res.pet_count} pet{res.pet_count > 1 ? "s" : ""}
                                    </div>
                                    {groupLabel ? (
                                        <div className="text-[10px] font-semibold text-brand-600 mt-1 uppercase tracking-wide">
                                            {groupLabel}
                                        </div>
                                    ) : null}
                                </td>
                                <td className="px-6 py-4">
                                    <div className="text-ink-700 font-medium">
                                        {format(checkInDate, "dd/MM")} - {format(checkOutDate, "dd/MM")}
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Badge className={cn("border px-2 py-0.5 text-[10px] font-bold", statusInfo.badgeClass)}>
                                            {statusInfo.label}
                                        </Badge>
                                        <Badge className={cn("border px-2 py-0.5 text-[10px] font-bold", stayStatusInfo.badgeClass)}>
                                            {stayStatusInfo.label}
                                        </Badge>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className="text-xs text-ink-500">
                                        {SOURCE_LABEL[res.source] ?? "Outro"}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => onOpenDetails(res)}
                                        className="rounded-full h-8 px-3 gap-1.5"
                                        aria-label={`Ver detalhes da reserva de ${res.tutor_name}`}
                                    >
                                        <ExternalLink className="h-4 w-4 text-ink-400 group-hover:text-brand-600" />
                                        <span className="text-xs font-semibold text-ink-500 group-hover:text-brand-600">
                                            Ver detalhes
                                        </span>
                                    </Button>
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
});
