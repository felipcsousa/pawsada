import { useEffect, useMemo, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, CalendarDays, PawPrint, Users, X } from "lucide-react";
import { ReservationRecord } from "@/domains/reservations";
import { formatDateRange, formatPetSummary, formatWhatsapp } from "../reservations/utils";
import { STATUS_META, STAY_STATUS_META } from "../reservations/constants";
import { cn } from "@/lib/utils";
import { WingRecord } from "@/domains/wings";
import { Analytics } from "@/domains/platform/analytics";

type QuickCheckinDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reservations: ReservationRecord[];
  wings: WingRecord[];
  isLoading: boolean;
  onSelectReservation: (reservation: ReservationRecord, groupReservations?: ReservationRecord[]) => void;
};

function normalizeText(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function normalizeDigits(value: string) {
  return value.replace(/\D/g, "");
}

export function QuickCheckinDialog({
  open,
  onOpenChange,
  reservations,
  wings,
  isLoading,
  onSelectReservation,
}: QuickCheckinDialogProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const wingMap = useMemo(() => new Map(wings.map((wing) => [wing.id, wing])), [wings]);
  const lastTrackedTerm = useRef("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Debounce search term update
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);

    return () => {
      clearTimeout(handler);
    };
  }, [searchTerm]);

  useEffect(() => {
    if (!open) {
      setSearchTerm("");
      setDebouncedSearchTerm("");
      lastTrackedTerm.current = "";
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const normalized = debouncedSearchTerm.trim();
    if (!normalized) return;
    if (normalized === lastTrackedTerm.current) return;
    lastTrackedTerm.current = normalized;
    Analytics.track("quick_checkin_search_performed", { term_length: normalized.length });
  }, [open, debouncedSearchTerm]);

  // ⚡ Bolt Optimization: Pre-compute group sizes to avoid O(N*M) filtering inside render loops
  const groupSizes = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of reservations) {
      if (r.allocation_group_id) {
        counts.set(r.allocation_group_id, (counts.get(r.allocation_group_id) || 0) + 1);
      }
    }
    return counts;
  }, [reservations]);

  const eligibleReservations = useMemo(
    () =>
      reservations.filter(
        (reservation) =>
          reservation.status === "confirmed" &&
          (reservation.stay_status ?? "not_arrived") === "not_arrived",
      ),
    [reservations],
  );

  const todayCheckins = useMemo(
    () => eligibleReservations.filter((reservation) => reservation.check_in_date === todayIso),
    [eligibleReservations, todayIso],
  );

  const searchResults = useMemo(() => {
    const term = normalizeText(debouncedSearchTerm);
    if (!term) return [];

    const digits = normalizeDigits(debouncedSearchTerm);
    return eligibleReservations.filter((reservation) => {
      const matchesTutor = normalizeText(reservation.tutor_name).includes(term);
      const matchesEmail = reservation.tutor_email ? normalizeText(reservation.tutor_email).includes(term) : false;
      const matchesPhone =
        digits.length >= 4 ? normalizeDigits(reservation.tutor_whatsapp).includes(digits) : false;
      const petDetails = Array.isArray(reservation.pet_details)
        ? (reservation.pet_details as { name?: string | null }[])
        : [];
      const matchesPet = petDetails.some((detail) => {
        const petName = detail?.name;
        if (!petName || typeof petName !== "string") return false;
        return normalizeText(petName).includes(term);
      });
      return matchesTutor || matchesEmail || matchesPhone || matchesPet;
    });
  }, [eligibleReservations, debouncedSearchTerm]);

  const isMobile = useIsMobile();

  // Shared content for both Drawer and Dialog
  const content = (
    <div className="space-y-6 px-6 py-5">
      <section className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-400">
          <Search className="h-3.5 w-3.5" />
          Buscar reserva
        </div>
        <div className="flex items-center gap-2 rounded-2xl border border-ink-200 bg-white px-3 py-2">
          <Search className="h-4 w-4 text-ink-400" />
          <Input
            ref={inputRef}
            className="border-0 p-0 text-sm focus-visible:ring-0"
            placeholder="Nome do tutor, pet ou WhatsApp"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            aria-label="Buscar reserva por nome, pet ou WhatsApp"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm("");
                inputRef.current?.focus();
              }}
              className="rounded-full p-1.5 text-ink-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 hover:text-ink-600 h-11 w-11 flex items-center justify-center md:h-8 md:w-8 md:p-0.5"
              aria-label="Limpar busca"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        {debouncedSearchTerm ? (
          <div className="space-y-3">
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2].map((item) => (
                  <Skeleton key={item} className="h-16 w-full rounded-2xl" />
                ))}
              </div>
            ) : searchResults.length ? (
              <div className="space-y-2">
                {searchResults.map((reservation) => (
                  <QuickCheckinRow
                    key={`search-${reservation.id}`}
                    reservation={reservation}
                    wingName={reservation.wing_id ? wingMap.get(reservation.wing_id)?.name : undefined}
                    groupSize={reservation.allocation_group_id ? groupSizes.get(reservation.allocation_group_id) || 0 : 0}
                    onSelect={(groupReservations) => onSelectReservation(reservation, groupReservations)}
                    eligibleReservations={eligibleReservations}
                  />
                ))}
              </div>
            ) : (
              <p className="text-xs text-ink-500">Nenhuma reserva encontrada para o termo informado.</p>
            )}
          </div>
        ) : (
          <p className="text-xs text-ink-500">Digite para localizar rapidamente qualquer reserva confirmada.</p>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ink-400">
          <CalendarDays className="h-3.5 w-3.5" />
          Chegadas de hoje
        </div>
        {isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-16 w-full rounded-2xl" />
            ))}
          </div>
        ) : todayCheckins.length ? (
          <div className="space-y-2">
            {todayCheckins.map((reservation) => (
              <QuickCheckinRow
                key={`today-${reservation.id}`}
                reservation={reservation}
                wingName={reservation.wing_id ? wingMap.get(reservation.wing_id)?.name : undefined}
                groupSize={reservation.allocation_group_id ? groupSizes.get(reservation.allocation_group_id) || 0 : 0}
                onSelect={(groupReservations) => onSelectReservation(reservation, groupReservations)}
                eligibleReservations={eligibleReservations}
              />
            ))}
          </div>
        ) : (
          <p className="text-xs text-ink-500">Nenhuma chegada confirmada para hoje.</p>
        )}
      </section>
    </div>
  );

  // Mobile: Bottom Drawer
  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="max-h-[90vh] rounded-t-3xl flex flex-col">
          <DrawerHeader className="border-b border-ink-100 px-6 py-5 shrink-0 text-left">
            <DrawerTitle>Check-in rápido</DrawerTitle>
            <DrawerDescription>Registre chegadas em poucos cliques durante a recepção.</DrawerDescription>
          </DrawerHeader>
          <div className="flex-1 overflow-y-auto">
            {content}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  // Desktop: Dialog
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl rounded-3xl p-0">
        <DialogHeader className="border-b border-ink-100 px-6 py-5">
          <DialogTitle>Check-in rápido</DialogTitle>
          <DialogDescription>Registre chegadas em poucos cliques durante a recepção.</DialogDescription>
        </DialogHeader>
        {content}
      </DialogContent>
    </Dialog>
  );
}

function QuickCheckinRow({
  reservation,
  wingName,
  groupSize,
  eligibleReservations,
  onSelect,
}: {
  reservation: ReservationRecord;
  wingName?: string;
  groupSize: number;
  eligibleReservations: ReservationRecord[];
  onSelect: (groupReservations?: ReservationRecord[]) => void;
}) {
  const statusInfo = STATUS_META[reservation.status];
  const stayStatusInfo = STAY_STATUS_META[reservation.stay_status ?? "not_arrived"];


  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ink-100 bg-white px-4 py-3">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-ink-900">{reservation.tutor_name}</p>
          <Badge className={cn("border px-2 py-0.5 text-[10px] font-bold", statusInfo.badgeClass)}>
            {statusInfo.label}
          </Badge>
          <Badge className={cn("border px-2 py-0.5 text-[10px] font-bold", stayStatusInfo.badgeClass)}>
            {stayStatusInfo.label}
          </Badge>
          {groupSize > 1 ? (
            <Badge className="border border-brand-200 bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-600">
              Grupo · {groupSize} alas
            </Badge>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-ink-500">
          <span className="flex items-center gap-1">
            <CalendarDays className="h-3.5 w-3.5" />
            {formatDateRange(reservation.check_in_date, reservation.check_out_date)}
          </span>
          <span className="flex items-center gap-1">
            <PawPrint className="h-3.5 w-3.5" />
            {formatPetSummary(reservation.pet_details)}
          </span>
          <span className="flex items-center gap-1">
            <Users className="h-3.5 w-3.5" />
            {formatWhatsapp(reservation.tutor_whatsapp)}
          </span>
          {wingName ? <span className="text-ink-600">Ala: {wingName}</span> : null}
        </div>
      </div>
      <Button
        className="rounded-full"
        onClick={() => {
          Analytics.track("quick_checkin_reservation_selected");
          if (reservation.allocation_group_id) {
            const groupRes = eligibleReservations.filter((item) => item.allocation_group_id === reservation.allocation_group_id);
            onSelect(groupRes.length > 1 ? groupRes : undefined);
          } else {
            onSelect(undefined);
          }
        }}
      >
        Fazer check-in
      </Button>
    </div>
  );
}
