"use client";

import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";
import type { ReservationRecord } from "@/lib/supabase/reservations";
import { getCalendarQuickAction } from "../actionRules";

interface CalendarDayAgendaProps {
  selectedDateIso: string;
  openMobile: boolean;
  onOpenMobileChange: (open: boolean) => void;
  reservations: ReservationRecord[];
  onOpenDetails: (reservation: ReservationRecord) => void;
  onQuickAction: (reservationId: string) => void;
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
  if (reservations.length === 0) {
    return <p className="text-ink-500 text-center py-8">Sem reservas para este dia.</p>;
  }

  return (
    <div>
      {reservations.map((reservation) => (
        <ReservationCard
          key={reservation.id}
          reservation={reservation}
          selectedDateIso={selectedDateIso}
          onOpenDetails={onOpenDetails}
          onQuickAction={onQuickAction}
        />
      ))}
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
}: CalendarDayAgendaProps) {
  const isMobile = useIsMobile();
  const formattedDate = format(parseISO(selectedDateIso), "dd 'de' MMMM", { locale: ptBR });
  const title = `Agenda de ${formattedDate}`;

  if (isMobile) {
    return (
      <Drawer open={openMobile} onOpenChange={onOpenMobileChange}>
        <DrawerContent className="max-h-[90vh] rounded-t-3xl">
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
