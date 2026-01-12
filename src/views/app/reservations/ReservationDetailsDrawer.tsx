import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { Drawer, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CalendarDays, MapPin, PawPrint, ClipboardList, User, Phone, LogIn, LogOut, UserX, RotateCcw } from "lucide-react";
import { ReservationRecord, fetchReservationEvents } from "@/lib/supabase/reservations";
import { WingWithRelations } from "@/lib/supabase/wings";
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

interface ReservationDetailsDrawerProps {
  reservation: ReservationRecord | null;
  wing?: WingWithRelations;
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
    queryKey: ["reservation:events", reservationId],
    queryFn: () => fetchReservationEvents(reservationId!),
    enabled: Boolean(reservationId),
  });

  // MUST be called before any early returns (Rules of Hooks)
  const isMobile = useIsMobile();

  if (!reservation) return null;

  const statusInfo = STATUS_META[reservation.status];
  const holdAlert = getHoldAlert(reservation.hold_expires_at);
  const actions =
    reservation.stay_status !== "not_arrived" ? [] : (STATUS_ACTIONS[reservation.status] ?? []);
  const nights = getNightCount(reservation.check_in_date, reservation.check_out_date);
  const stayStatusInfo = STAY_STATUS_META[reservation.stay_status ?? "not_arrived"];
  const todayIso = format(new Date(), "yyyy-MM-dd");
  const effectiveStayStatus = reservation.stay_status ?? "not_arrived";
  const canEditReservation =
    reservation.status !== "cancelled" &&
    reservation.status !== "declined" &&
    reservation.stay_status !== "checked_out";
  const canCheckIn = reservation.status === "confirmed" && effectiveStayStatus === "not_arrived";
  const canCheckOut = effectiveStayStatus === "checked_in";
  const canNoShow =
    reservation.status === "confirmed" &&
    effectiveStayStatus === "not_arrived" &&
    reservation.check_in_date <= todayIso;
  const canReopenNoShow = reservation.status === "confirmed" && effectiveStayStatus === "no_show";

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
    <>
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

      <div className="grid gap-4 md:grid-cols-2">
        <InfoBlock
          icon={CalendarDays}
          title="Período"
          description={formatDateRange(reservation.check_in_date, reservation.check_out_date)}
          helper={`${nights} noite${nights > 1 ? "s" : ""} · ${reservation.pet_count} pet${reservation.pet_count > 1 ? "s" : ""}`}
          action={
            canEditReservation ? (
              <Button
                size="sm"
                variant="secondary"
                className="rounded-full text-xs font-semibold px-4"
                onClick={() => onEditDates(reservation)}
                disabled={isEditingDetails}
              >
                Alterar datas
              </Button>
            ) : null
          }
        />
        <InfoBlock
          icon={MapPin}
          title={reservation.status === "confirmed" ? "Ala atribuída" : "Ala sugerida"}
          description={wing?.name ?? "Não atribuída"}
          helper={wing?.allowed_species?.join(" / ")}
          action={
            canEditReservation ? (
              <Button
                size="sm"
                variant="secondary"
                className="rounded-full text-xs font-semibold px-4"
                onClick={() => onEditWing(reservation)}
                disabled={isEditingDetails}
              >
                Alterar ala
              </Button>
            ) : null
          }
        />
        <InfoBlock
          icon={PawPrint}
          title="Pets informados"
          description={formatPetSummary(reservation.pet_details)}
          helper={`${reservation.pet_count} no total${reservation.absent_pet_count ? ` · ${reservation.absent_pet_count} não compareceu` : ""}`}
          action={
            canEditReservation ? (
              <Button
                size="sm"
                variant="secondary"
                className="rounded-full text-xs font-semibold px-4"
                onClick={() => onEditPets(reservation)}
                disabled={isEditingDetails}
              >
                Editar pets
              </Button>
            ) : null
          }
        />
        <InfoBlock
          icon={ClipboardList}
          title="Origem"
          description={SOURCE_LABEL[reservation.source] ?? "Outro canal"}
          helper={`Criado em ${formatDisplayDate(reservation.created_at)}`}
        />
        <InfoBlock
          icon={User}
          title="Tutor"
          description={reservation.tutor_name}
          helper={reservation.tutor_email ?? "Sem e-mail"}
        />
        <InfoBlock
          icon={Phone}
          title="WhatsApp"
          description={formatWhatsapp(reservation.tutor_whatsapp)}
          helper="Clique para abrir conversa"
          action={
            <Button
              asChild
              size="sm"
              variant="secondary"
              className="rounded-full text-xs font-semibold px-4"
            >
              <a
                href={`https://wa.me/55${reservation.tutor_whatsapp.replace(/\D/g, "")}`}
                target="_blank"
                rel="noreferrer"
              >
                Abrir chat
              </a>
            </Button>
          }
        />
      </div>

      <div className="rounded-2xl border border-ink-100 bg-ink-50/40 p-5 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-ink-400">Estadia</p>
            <p className="text-sm text-ink-600">{stayStatusInfo.description}</p>
          </div>
          <Badge className={cn("border text-[10px] font-semibold px-3 py-1 rounded-full", stayStatusInfo.badgeClass)}>
            {stayStatusInfo.label}
          </Badge>
        </div>
        <div className="grid gap-3 md:grid-cols-3 text-xs text-ink-600">
          <div>
            <p className="text-[10px] uppercase font-bold text-ink-400">Check-in real</p>
            <p className="font-semibold text-ink-800">
              {reservation.actual_check_in_at ? formatDisplayDateTime(reservation.actual_check_in_at) : "—"}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-ink-400">Check-out real</p>
            <p className="font-semibold text-ink-800">
              {reservation.actual_check_out_at ? formatDisplayDateTime(reservation.actual_check_out_at) : "—"}
            </p>
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-ink-400">Valor final</p>
            <p className="font-semibold text-ink-800">
              {reservation.final_total_amount !== null && reservation.final_total_amount !== undefined
                ? formatCurrencyBRL(reservation.final_total_amount)
                : "—"}
            </p>
          </div>
        </div>
        {reservation.check_in_note || reservation.check_out_note || reservation.no_show_note ? (
          <div className="rounded-xl border border-ink-100 bg-white/70 p-3 text-xs text-ink-600">
            {reservation.check_in_note && <p>Check-in: {reservation.check_in_note}</p>}
            {reservation.check_out_note && <p>Check-out: {reservation.check_out_note}</p>}
            {reservation.no_show_note && <p>Não compareceu: {reservation.no_show_note}</p>}
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {canCheckIn ? (
            <Button
              type="button"
              className="rounded-full"
              onClick={() => onStayActionSelect(reservation, "check_in")}
              disabled={isStayUpdating}
            >
              <LogIn className="mr-2 h-4 w-4" />
              Fazer check-in
            </Button>
          ) : null}
          {canCheckOut ? (
            <Button
              type="button"
              variant="secondary"
              className="rounded-full"
              onClick={() => onStayActionSelect(reservation, "check_out")}
              disabled={isStayUpdating}
            >
              <LogOut className="mr-2 h-4 w-4" />
              Fazer check-out
            </Button>
          ) : null}
          {canNoShow ? (
            <Button
              type="button"
              variant="outline"
              className="rounded-full border-rose-200 text-rose-600 hover:bg-rose-50"
              onClick={() => onStayActionSelect(reservation, "no_show")}
              disabled={isStayUpdating}
            >
              <UserX className="mr-2 h-4 w-4" />
              Marcar não compareceu
            </Button>
          ) : null}
          {canReopenNoShow ? (
            <Button
              type="button"
              variant="secondary"
              className="rounded-full"
              onClick={() => onStayActionSelect(reservation, "revert_no_show")}
              disabled={isStayUpdating}
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Reabrir check-in
            </Button>
          ) : null}
          {!canCheckIn && !canCheckOut && !canNoShow && !canReopenNoShow ? (
            <p className="text-xs text-ink-500 italic">
              {reservation.status !== "confirmed"
                ? "Confirme a reserva para liberar ações de estadia."
                : "Ações de estadia concluídas."}
            </p>
          ) : null}
        </div>
      </div>

      <div className="rounded-2xl border border-ink-100 bg-white p-5">
        <p className="text-[10px] font-bold uppercase tracking-widest text-ink-400 mb-4">Histórico da reserva</p>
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

      {reservation.notes && (
        <div className="rounded-2xl border border-ink-100 bg-brand-50/20 p-5">
          <p className="text-[10px] font-bold uppercase tracking-widest text-brand-600 mb-2">Comentário do Tutor</p>
          <p className="text-sm text-ink-700 leading-relaxed whitespace-pre-line font-medium italic">"{reservation.notes}"</p>
        </div>
      )}

      {reservation.total_amount && (
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50/30 p-5 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-600 mb-1">Cotação Estimada</p>
            <p className="text-2xl font-black text-emerald-900 leading-none">{formatCurrencyBRL(reservation.total_amount)}</p>
          </div>
          <div className="text-[10px] text-emerald-600 font-medium text-right max-w-[120px] leading-tight">
            Valor visualizado pelo tutor no envio.
          </div>
        </div>
      )}
    </>
  );

  // Mobile: Bottom Drawer
  if (isMobile) {
    return (
      <Drawer open={Boolean(reservation)} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
        <DrawerContent className="max-h-[90vh] min-h-[60vh] rounded-t-3xl bg-white flex flex-col">
          <DrawerHeader className="px-6 pt-6 pb-2 shrink-0">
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
      <SheetContent className="w-full sm:max-w-2xl p-0 flex flex-col overflow-hidden">
        <SheetHeader className="px-6 pt-6 pb-2 shrink-0 text-left">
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
