"use client";

import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import type { ReservationRecord } from "@/domains/reservations";
import { getCalendarQuickAction } from "../actionRules";

interface CalendarDayAgendaProps {
  selectedDateIso: string;
  openMobile: boolean;
  onOpenMobileChange: (open: boolean) => void;
  reservations: ReservationRecord[];
  onOpenDetails: (reservation: ReservationRecord) => void;
  onQuickAction: (reservationId: string) => void;
  /**
   * When true, forces Drawer rendering regardless of viewport width.
   * The parent controls this based on its own breakpoint logic so the
   * drawer-vs-inline decision stays centralized.
   */
  forceDrawer?: boolean;
}

// Helper function to get ISO date string from a Date
function getIsoDate(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

// Categorize reservations into pending, completed, and informational
function categorizeReservations(
  reservations: ReservationRecord[],
  selectedDateIso: string
): {
  pending: ReservationRecord[];
  completed: ReservationRecord[];
  informational: ReservationRecord[];
} {
  const pending: ReservationRecord[] = [];
  const completed: ReservationRecord[] = [];
  const informational: ReservationRecord[] = [];

  reservations.forEach((r) => {
    const hasQuickAction = getCalendarQuickAction(r, selectedDateIso) !== null;
    const hasCompletedActivity =
      (r.actual_check_in_at && getIsoDate(parseISO(r.actual_check_in_at)) === selectedDateIso) ||
      (r.actual_check_out_at && getIsoDate(parseISO(r.actual_check_out_at)) === selectedDateIso) ||
      (r.last_status_changed_at && getIsoDate(parseISO(r.last_status_changed_at)) === selectedDateIso);

    if (hasQuickAction) {
      pending.push(r);
    } else if (hasCompletedActivity) {
      completed.push(r);
    } else {
      // Reservations that cover the day but have no action or completed activity.
      // Shown in a neutral informational section instead of "Ações pendentes".
      informational.push(r);
    }
  });

  return { pending, completed, informational };
}

interface ReservationCardProps {
  reservation: ReservationRecord;
  selectedDateIso: string;
  onOpenDetails: (reservation: ReservationRecord) => void;
  onQuickAction: (reservationId: string) => void;
}

function ReservationCard({ reservation, selectedDateIso, onOpenDetails, onQuickAction }: ReservationCardProps) {
  const quickAction = getCalendarQuickAction(reservation, selectedDateIso);
  const petText = `${reservation.pet_count} ${reservation.pet_count === 1 ? "pet" : "pets"}`;

  return (
    <div className="p-4 border rounded-lg bg-white mb-3">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h4 className="font-semibold text-ink-900">{reservation.tutor_name}</h4>
          <p className="text-sm text-ink-500">{petText}</p>
        </div>
      </div>
      <div className="flex gap-2 mt-3">
        {quickAction && (
          <Button
            size="sm"
            variant="default"
            onClick={() => onQuickAction(reservation.id)}
          >
            {quickAction.label}
          </Button>
        )}
        <Button
          size="sm"
          variant="outline"
          onClick={() => onOpenDetails(reservation)}
        >
          Ver detalhes
        </Button>
      </div>
    </div>
  );
}

// Card for completed historical activities
function CompletedActivityCard({
  reservation,
  selectedDateIso,
  onOpenDetails,
}: {
  reservation: ReservationRecord;
  selectedDateIso: string;
  onOpenDetails: (reservation: ReservationRecord) => void;
}) {
  // Determine what activity was completed
  let activityLabel = "Atividade registrada";

  if (reservation.actual_check_in_at &&
      getIsoDate(parseISO(reservation.actual_check_in_at)) === selectedDateIso) {
    activityLabel = "Check-in realizado";
  } else if (reservation.actual_check_out_at &&
             getIsoDate(parseISO(reservation.actual_check_out_at)) === selectedDateIso) {
    activityLabel = "Check-out realizado";
  } else if (reservation.last_status_changed_at &&
             getIsoDate(parseISO(reservation.last_status_changed_at)) === selectedDateIso) {
    activityLabel = "Status atualizado";
  }

  const petText = `${reservation.pet_count} ${reservation.pet_count === 1 ? "pet" : "pets"}`;

  return (
    <div className="p-4 border rounded-lg bg-ink-50 mb-3 border-ink-200">
      <div className="flex items-center justify-between mb-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-ink-400" aria-hidden="true" />
            <h4 className="font-semibold text-ink-900">{reservation.tutor_name}</h4>
          </div>
          <p className="text-sm text-ink-500">{petText}</p>
          <p className="text-xs text-ink-400 mt-1">{activityLabel}</p>
        </div>
      </div>
      <div className="flex gap-2 mt-3">
        <Button
          size="sm"
          variant="outline"
          onClick={() => onOpenDetails(reservation)}
        >
          Ver detalhes
        </Button>
      </div>
    </div>
  );
}

function InformationalReservationCard({
  reservation,
  onOpenDetails,
}: {
  reservation: ReservationRecord;
  onOpenDetails: (reservation: ReservationRecord) => void;
}) {
  const petText = `${reservation.pet_count} ${reservation.pet_count === 1 ? "pet" : "pets"}`;

  return (
    <div className="p-4 border rounded-lg bg-white mb-3 border-ink-200">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h4 className="font-semibold text-ink-900">{reservation.tutor_name}</h4>
          <p className="text-sm text-ink-500">{petText}</p>
        </div>
      </div>
      <div className="flex gap-2 mt-3">
        <Button
          size="sm"
          variant="outline"
          onClick={() => onOpenDetails(reservation)}
        >
          Ver detalhes
        </Button>
      </div>
    </div>
  );
}

function ReservationList({
  reservations,
  selectedDateIso,
  onOpenDetails,
  onQuickAction,
}: {
  reservations: ReservationRecord[];
  selectedDateIso: string;
  onOpenDetails: (reservation: ReservationRecord) => void;
  onQuickAction: (reservationId: string) => void;
}) {
  const { pending, completed, informational } = categorizeReservations(reservations, selectedDateIso);

  if (reservations.length === 0) {
    return <p className="text-ink-500 text-center py-8">Sem reservas para este dia.</p>;
  }

  return (
    <div className="space-y-6">
      {/* Pending Actions Section */}
      {pending.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-ink-500 uppercase tracking-wider mb-3">
            Ações pendentes ({pending.length})
          </h4>
          {pending.map((reservation) => (
            <ReservationCard
              key={reservation.id}
              reservation={reservation}
              selectedDateIso={selectedDateIso}
              onOpenDetails={onOpenDetails}
              onQuickAction={onQuickAction}
            />
          ))}
        </div>
      )}

      {/* Completed Activities Section */}
      {completed.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-ink-500 uppercase tracking-wider mb-3">
            Atividades concluídas ({completed.length})
          </h4>
          {completed.map((reservation) => (
            <CompletedActivityCard
              key={reservation.id}
              reservation={reservation}
              selectedDateIso={selectedDateIso}
              onOpenDetails={onOpenDetails}
            />
          ))}
        </div>
      )}

      {/* Informational Section — reservations covering the day with no action */}
      {informational.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-ink-500 uppercase tracking-wider mb-3">
            Reservas do dia ({informational.length})
          </h4>
          {informational.map((reservation) => (
            <InformationalReservationCard
              key={reservation.id}
              reservation={reservation}
              onOpenDetails={onOpenDetails}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function CalendarDayAgenda({
  selectedDateIso,
  openMobile,
  onOpenMobileChange,
  reservations,
  onOpenDetails,
  onQuickAction,
  forceDrawer = false,
}: CalendarDayAgendaProps) {
  const isMobile = useIsMobile();
  const formattedDate = format(parseISO(selectedDateIso), "dd 'de' MMMM", { locale: ptBR });
  const title = `Agenda de ${formattedDate}`;

  if (isMobile || forceDrawer) {
    return (
      <Drawer open={openMobile} onOpenChange={onOpenMobileChange}>
        <DrawerContent className="max-h-[90vh] rounded-t-3xl" aria-describedby={undefined}>
          <DrawerHeader>
            <DrawerTitle>{title}</DrawerTitle>
          </DrawerHeader>
          <div className="overflow-y-auto px-4 pb-6">
            <ReservationList
              reservations={reservations}
              selectedDateIso={selectedDateIso}
              onOpenDetails={onOpenDetails}
              onQuickAction={onQuickAction}
            />
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <aside className="w-80 bg-white border-l border-ink-200 h-full overflow-y-auto">
      <div className="p-4">
        <h3 className="text-lg font-semibold mb-4">{title}</h3>
        <ReservationList
          reservations={reservations}
          selectedDateIso={selectedDateIso}
          onOpenDetails={onOpenDetails}
          onQuickAction={onQuickAction}
        />
      </div>
    </aside>
  );
}
