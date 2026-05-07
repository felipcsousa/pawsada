import { useCallback, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { format } from "date-fns";
import { Drawer, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarDays, MapPin, PawPrint, ClipboardList, User, Phone } from "lucide-react";
import { ReservationRecord, reservationKeys, fetchReservationEvents } from "@/domains/reservations";
import { WingWithRelations } from "@/domains/wings";
import type { HotelRecord } from "@/domains/hotels";
import { showError } from "@/lib/feedback";
import { ReservationAction, ReservationStayAction } from "./types";
import { STATUS_META, STATUS_ACTIONS, SOURCE_LABEL, STAY_STATUS_META, EVENT_TYPE_LABELS } from "./constants";
import {
  getHoldAlert,
  getNightCount,
  formatDateRange,
  formatPetSummary,
  formatDisplayDate,
  formatWhatsapp,
  formatDisplayDateTime,
  formatEventActor,
  formatCurrencyBRL
} from "./utils";
import { cn } from "@/lib/utils";
import { type MessageTemplateId } from "@/domains/reservations";
import { ReservationStatusTimeline } from "./ReservationStatusTimeline";
import { ReservationActionCard } from "./ReservationActionCard";
import { QuickMessagesCard } from "./QuickMessagesCard";

interface ReservationDetailsDrawerProps {
  reservation: ReservationRecord | null;
  wing?: WingWithRelations;
  hotel?: HotelRecord | null;
  onClose: () => void;
  onActionSelect: (reservation: ReservationRecord, action: ReservationAction) => void;
  onStayActionSelect: (reservation: ReservationRecord, action: ReservationStayAction) => void;
  onEditWing: (reservation: ReservationRecord) => void;
  onEditDates: (reservation: ReservationRecord) => void;
  onEditPets: (reservation: ReservationRecord) => void;
  isUpdating: boolean;
  isStayUpdating: boolean;
  isEditingDetails: boolean;
}

export function ReservationDetailsDrawer({
  reservation,
  wing,
  hotel,
  onClose,
  onActionSelect,
  onStayActionSelect,
  onEditWing,
  onEditDates,
  onEditPets,
  isUpdating,
  isStayUpdating,
  isEditingDetails,
}: ReservationDetailsDrawerProps) {
  const reservationId = reservation?.id ?? null;
  const { data: events = [], isLoading: loadingEvents } = useQuery({
    queryKey: reservationKeys.eventsById(reservationId!),
    queryFn: () => fetchReservationEvents(reservationId!),
    enabled: Boolean(reservationId),
  });
  const messageMutation = useMutation({
    mutationFn: async (payload: { reservationId: string; templateId: MessageTemplateId; message: string }) => {
      const { logReservationMessageSent } = await import("@/../app/(app)/(protected)/reservations/actions");
      return logReservationMessageSent(payload);
    },
    onError: () => {
      showError("Nao foi possivel registrar a mensagem", undefined, "Tente novamente em instantes.");
    },
  });

  // MUST be called before any early returns (Rules of Hooks)
  const isMobile = useIsMobile();

  const handleMessageSent = useCallback(
    (templateId: MessageTemplateId, message: string) => {
      messageMutation.mutate({
        reservationId: reservation?.id ?? "",
        templateId,
        message,
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reservation?.id],
  );

  if (!reservation) return null;

  // Derived state
  const statusInfo = STATUS_META[reservation.status];
  const holdAlert = getHoldAlert(reservation.hold_expires_at);
  const actions =
    reservation.stay_status !== "not_arrived" ? [] : (STATUS_ACTIONS[reservation.status] ?? []);
  const nights = getNightCount(reservation.check_in_date, reservation.check_out_date);
  const todayIso = format(new Date(), "yyyy-MM-dd");
  const canEditReservation =
    reservation.status !== "cancelled" &&
    reservation.status !== "declined" &&
    reservation.stay_status !== "checked_out";

  // Shared header content
  const headerContent = (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-ink-500 font-medium">Pedido #{reservation.id.slice(0, 8)}</p>
          <span className="text-ink-900 text-2xl font-bold">{reservation.tutor_name}</span>
        </div>
        <Badge className={cn("border text-xs font-semibold px-3 py-1 rounded-full", statusInfo.badgeClass)}>
          {statusInfo.label}
        </Badge>
      </div>
      <p className="text-sm text-ink-400 mt-1">{statusInfo.description}</p>
    </>
  );

  // Shared footer content
  const footerContent = actions.length ? (
    <div className="flex flex-wrap gap-3">
      {actions.map((action) => (
        <Button
          key={action.target}
          variant={action.variant}
          className="flex-1 rounded-full h-11 font-bold text-sm"
          onClick={() => onActionSelect(reservation, action)}
          disabled={isUpdating}
        >
          <action.icon className="mr-2 h-4 w-4" aria-hidden="true" />
          {action.label}
        </Button>
      ))}
    </div>
  ) : (
    <p className="text-center w-full text-sm text-ink-400 font-medium italic">Este pedido está concluído.</p>
  );

  // Shared main content
  const mainContent = (
    <div className="space-y-6">
      {/* SECTION 1: Identity & Context */}
      <div className="space-y-4">
        {holdAlert && (
          <div
            className={cn(
              "rounded-2xl border px-4 py-3 text-sm font-medium",
              holdAlert.variant === "danger"
                ? "border-destructive/20 bg-destructive/5 text-destructive"
                : "border-amber-200 bg-amber-50 text-amber-800",
            )}
          >
            {holdAlert.message}
          </div>
        )}

        {/* Inline Summary - Período, Ala, Pets em grid compacto */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-ink-100 p-3 text-center">
            <CalendarDays className="h-4 w-4 text-brand-500 mx-auto mb-1" aria-hidden="true" />
            <p className="text-xs font-bold text-ink-900">{formatDateRange(reservation.check_in_date, reservation.check_out_date)}</p>
            <p className="text-[10px] text-ink-400">{nights} noite{nights > 1 ? "s" : ""}</p>
            {canEditReservation && (
              <Button
                size="sm"
                variant="ghost"
                className="h-6 text-[10px] text-brand-600 px-2 mt-1"
                onClick={() => onEditDates(reservation)}
                disabled={isEditingDetails}
              >
                Alterar
              </Button>
            )}
          </div>
          <div className="rounded-xl border border-ink-100 p-3 text-center">
            <MapPin className="h-4 w-4 text-brand-500 mx-auto mb-1" aria-hidden="true" />
            <p className="text-xs font-bold text-ink-900 truncate">{wing?.name ?? "Não atribuída"}</p>
            <p className="text-[10px] text-ink-400 truncate">{wing?.allowed_species?.join(" / ") ?? "—"}</p>
            {canEditReservation && (
              <Button
                size="sm"
                variant="ghost"
                className="h-6 text-[10px] text-brand-600 px-2 mt-1"
                onClick={() => onEditWing(reservation)}
                disabled={isEditingDetails}
              >
                Alterar
              </Button>
            )}
          </div>
          <div className="rounded-xl border border-ink-100 p-3 text-center">
            <PawPrint className="h-4 w-4 text-brand-500 mx-auto mb-1" aria-hidden="true" />
            <p className="text-xs font-bold text-ink-900">{reservation.pet_count} pet{reservation.pet_count > 1 ? "s" : ""}</p>
            <p className="text-[10px] text-ink-400 truncate">{formatPetSummary(reservation.pet_details) || "—"}</p>
            {canEditReservation && (
              <Button
                size="sm"
                variant="ghost"
                className="h-6 text-[10px] text-brand-600 px-2 mt-1"
                onClick={() => onEditPets(reservation)}
                disabled={isEditingDetails}
              >
                Editar
              </Button>
            )}
          </div>
        </div>

        {/* Tutor Notes */}
        {reservation.notes && (
          <div className="rounded-2xl border border-brand-100 bg-brand-50/20 p-4">
            <p className="text-[10px] font-bold uppercase tracking-widest text-brand-600 mb-1">Comentário do Tutor</p>
            <p className="text-xs text-ink-700 leading-relaxed whitespace-pre-line font-medium italic">"{reservation.notes}"</p>
          </div>
        )}
      </div>

      {/* SECTION 2: Action & Status */}
      <div className="space-y-4">
        <ReservationActionCard
          reservation={reservation}
          onStatusAction={onActionSelect}
          onStayAction={onStayActionSelect}
          isUpdating={isUpdating}
          isStayUpdating={isStayUpdating}
        />
        <ReservationStatusTimeline reservation={reservation} events={events} />
      </div>

      {/* SECTION 3: Communication */}
      <div className="space-y-4">
        {/* Tutor Contact */}
        <div className="rounded-2xl border border-ink-100 bg-white p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-10 w-10 rounded-full bg-brand-100 flex items-center justify-center shrink-0">
                <User className="h-5 w-5 text-brand-600" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-ink-900 truncate">{reservation.tutor_name}</p>
                <p className="text-xs text-ink-500 truncate">{formatWhatsapp(reservation.tutor_whatsapp)}</p>
              </div>
            </div>
            <Button
              asChild
              size="sm"
              className="rounded-full bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
            >
              <a
                href={`https://wa.me/55${reservation.tutor_whatsapp.replace(/\D/g, "")}`}
                target="_blank"
                rel="noreferrer"
              >
                <Phone className="h-4 w-4 mr-1.5" aria-hidden="true" />
                WhatsApp
              </a>
            </Button>
          </div>
          {reservation.tutor_email && (
            <p className="text-xs text-ink-400 mt-2 pl-13">{reservation.tutor_email}</p>
          )}
        </div>

        {/* Quick Messages */}
        <QuickMessagesCard
          reservation={reservation}
          hotel={hotel}
          wing={wing}
          events={events}
          isSending={messageMutation.isPending}
          onSent={handleMessageSent}
        />
      </div>

      {/* SECTION 4: Financial & Stay Facts */}
      <div className="space-y-3">
        {/* Expected/Quoted Value */}
        {reservation.total_amount && (
          <div className="rounded-2xl border border-emerald-100 bg-gradient-to-r from-emerald-50/80 to-white p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-emerald-100 flex items-center justify-center shrink-0">
                <span className="text-lg font-black text-emerald-700">R$</span>
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-600 mb-0.5">Orçamento Previsto</p>
                <div className="flex items-baseline gap-2">
                  <p className="text-xl font-black text-emerald-900 leading-none">{formatCurrencyBRL(reservation.total_amount)}</p>
                  <p className="text-[10px] text-emerald-600 font-medium">
                    ({nights} noite{nights > 1 ? "s" : ""} · {reservation.nightly_rate ? `${formatCurrencyBRL(reservation.nightly_rate)}/noites` : "Estimado"})
                  </p>
                </div>
              </div>
            </div>
            {reservation.final_total_amount !== null && reservation.final_total_amount !== reservation.total_amount && (
              <div className="text-right">
                <p className="text-[10px] text-ink-400 font-medium">Valor final cobrado</p>
                <p className="text-sm font-bold text-ink-900">{formatCurrencyBRL(reservation.final_total_amount)}</p>
              </div>
            )}
          </div>
        )}

        {/* Actual Stay Events & Adjustments */}
        {(reservation.actual_check_in_at || reservation.actual_check_out_at || reservation.final_total_amount !== null) && (
          <div className="rounded-2xl border border-ink-100 bg-ink-50/50 p-5 space-y-4">
            <p className="text-[10px] font-bold uppercase tracking-widest text-ink-500">
              Registros da Estadia Real
            </p>
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
              {(reservation.actual_check_in_at || reservation.check_in_note) && (
                <div className="space-y-1">
                  <p className="text-[10px] uppercase font-bold text-ink-400">Entrada (Real)</p>
                  <p className="text-xs font-semibold text-ink-900">
                    {reservation.actual_check_in_at ? formatDisplayDateTime(reservation.actual_check_in_at) : "—"}
                  </p>
                  {reservation.check_in_note && <p className="text-[10px] text-ink-500 italic mt-1">{reservation.check_in_note}</p>}
                </div>
              )}
              {(reservation.actual_check_out_at || reservation.check_out_note) && (
                <div className="space-y-1">
                  <p className="text-[10px] uppercase font-bold text-ink-400">Saída (Real)</p>
                  <p className="text-xs font-semibold text-ink-900">
                    {reservation.actual_check_out_at ? formatDisplayDateTime(reservation.actual_check_out_at) : "—"}
                  </p>
                  {reservation.check_out_note && <p className="text-[10px] text-ink-500 italic mt-1">{reservation.check_out_note}</p>}
                </div>
              )}
              {reservation.no_show_note && (
                <div className="space-y-1">
                  <p className="text-[10px] uppercase font-bold text-ink-400">Anotação (No-show)</p>
                  <p className="text-[10px] text-ink-500 italic">{reservation.no_show_note}</p>
                </div>
              )}
              {reservation.actual_check_in_at && (
                <div className="space-y-1">
                  <p className="text-[10px] uppercase font-bold text-ink-400">Assinatura do responsável</p>
                  <p className="text-xs font-semibold text-ink-900">
                    {reservation.check_in_signature_status === "collected"
                      ? "Coletada"
                      : reservation.check_in_signature_status === "skipped"
                        ? "Não coletada"
                        : "Sem registro"}
                  </p>
                </div>
              )}
            </div>
            {reservation.final_total_amount !== null && reservation.final_total_amount !== reservation.total_amount && (
              <div className="pt-3 border-t border-ink-100/60 mt-2">
                <p className="text-xs flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold text-ink-400">Ajuste no valor</span>
                  <span className="font-bold text-ink-900">{formatCurrencyBRL(reservation.final_total_amount ?? 0)} final vs {formatCurrencyBRL(reservation.total_amount ?? 0)} previsto</span>
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* SECTION 5: Audit Log / History */}
      <div className="rounded-2xl border border-ink-100 bg-white p-5">
        <p className="text-[10px] font-bold uppercase tracking-widest text-ink-400 mb-4">Histórico GERAL DA reserva</p>
        {loadingEvents ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="h-4 w-1/3 rounded-full" />
                <Skeleton className="h-3 w-full rounded-full" />
              </div>
            ))}
          </div>
        ) : events.length ? (
          <ul className="space-y-4 relative before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-ink-100">
            {events.map((event) => (
              <li key={event.id} className="pl-6 relative">
                <div className="absolute left-0 top-1.5 h-4 w-4 rounded-full border-2 border-white bg-brand-400 shadow-sm" />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-bold text-ink-900">
                    {event.event_type && event.event_type !== "status_change"
                      ? EVENT_TYPE_LABELS[event.event_type] ?? event.event_type
                      : STATUS_META[event.status]?.label ?? event.status}
                  </div>
                  <span className="text-[10px] font-medium text-ink-400">{formatDisplayDateTime(event.created_at)}</span>
                </div>
                <p className="text-[10px] text-ink-500 mt-0.5">
                  Por {formatEventActor(event.actor_name, event.actor_email)}
                </p>
                {event.note && (
                  <div className="mt-2 text-sm text-ink-600 bg-ink-50/50 p-2.5 rounded-lg border border-ink-100/50">
                    {event.note}
                  </div>
                )}
                {event.changes_json && typeof event.changes_json === 'object' && Object.keys(event.changes_json).length > 0 && (
                  <div className="mt-2 text-xs bg-ink-50 p-2 rounded-lg border border-ink-100/50">
                    {Object.entries(event.changes_json as Record<string, { before: unknown; after: unknown }>).map(([key, change]) => (
                      <div key={key} className="flex items-center gap-2 mb-1 last:mb-0">
                        <span className="text-ink-400 font-medium">{key}:</span>
                        <span className="line-through text-rose-500">{String(change.before)}</span>
                        <span className="text-ink-400">→</span>
                        <span className="text-emerald-600 font-medium">{String(change.after)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-400 italic">Nenhuma interação registrada.</p>
        )}
      </div>
    </div>
  );

  // Mobile: Bottom Drawer
  if (isMobile) {
    return (
      <Drawer open={Boolean(reservation)} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
        <DrawerContent className="max-h-[90vh] min-h-[60vh] rounded-t-3xl bg-white flex flex-col" aria-describedby={undefined}>
          <DrawerHeader className="px-6 pt-6 pb-2 shrink-0">
            <DrawerTitle className="sr-only">Detalhes do pedido</DrawerTitle>
            {headerContent}
          </DrawerHeader>
          <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-6">
            {mainContent}
          </div>
          <DrawerFooter className="border-t border-ink-100 bg-white px-6 py-5 shrink-0">
            {footerContent}
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    );
  }

  // Desktop: Side Sheet
  return (
    <Sheet open={Boolean(reservation)} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <SheetContent className="w-full sm:max-w-2xl p-0 flex flex-col overflow-hidden" aria-describedby={undefined}>
        <SheetHeader className="px-6 pt-6 pb-2 shrink-0 text-left">
          <SheetTitle className="sr-only">Detalhes do pedido</SheetTitle>
          {headerContent}
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-6">
          {mainContent}
        </div>
        <SheetFooter className="border-t border-ink-100 bg-white px-6 py-5 shrink-0">
          {footerContent}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function InfoBlock({
  icon: Icon,
  title,
  description,
  helper,
  action,
}: {
  icon: React.ElementType;
  title: string;
  description: string;
  helper?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-ink-100 p-4 transition-colors hover:border-brand-100 hover:bg-brand-50/5 group">
      <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-ink-400 mb-2">
        <Icon className="h-3.5 w-3.5 text-brand-500 group-hover:scale-110 transition-transform" aria-hidden="true" />
        {title}
      </div>
      <p className="text-sm font-bold text-ink-900 leading-tight">{description}</p>
      {helper && <p className="text-[10px] text-ink-400 font-medium mt-1">{helper}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
