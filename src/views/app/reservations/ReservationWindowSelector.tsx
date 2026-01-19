import { useMemo, useState } from "react";
import { CalendarDays, ChevronRight } from "lucide-react";
import { format, parseISO, differenceInCalendarDays, addDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { cn } from "@/lib/utils";
import {
  MAX_RESERVATION_WINDOW_DAYS,
  areReservationWindowsEqual,
  buildReservationWindowFromOffsets,
  buildReservationWindow,
  type ReservationWindow,
} from "@/lib/reservations/reservationWindow";
import { formatDisplayDate } from "./utils";
import { useIsMobile } from "@/hooks/use-mobile";

type ReservationWindowPreset = {
  id: string;
  label: string;
  pastDays: number;
  futureDays: number;
  isDefault?: boolean;
};

const WINDOW_PRESETS: ReservationWindowPreset[] = [
  {
    id: "recent",
    label: "Últimos 7 dias + próximos 30 dias",
    pastDays: 7,
    futureDays: 30,
  },
  {
    id: "standard",
    label: "Últimos 30 dias + próximos 30 dias",
    pastDays: 30,
    futureDays: 30,
    isDefault: true,
  },
  {
    id: "extended",
    label: "Últimos 30 dias + próximos 60 dias",
    pastDays: 30,
    futureDays: 60,
  },
];

type ReservationWindowSelectorProps = {
  startIso: string;
  endIso: string;
  onSelectWindow: (window: ReservationWindow) => void;
};

type ViewMode = "presets" | "custom";

export function ReservationWindowSelector({
  startIso,
  endIso,
  onSelectWindow,
}: ReservationWindowSelectorProps) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("presets");
  const [referenceDate, setReferenceDate] = useState<Date>(() => new Date());
  const currentWindow = useMemo(() => ({ startIso, endIso }), [startIso, endIso]);

  // Custom date range state
  const [customStartDate, setCustomStartDate] = useState<Date | undefined>(() =>
    startIso ? parseISO(startIso) : undefined
  );
  const [customEndDate, setCustomEndDate] = useState<Date | undefined>(() =>
    endIso ? parseISO(endIso) : undefined
  );

  const presets = useMemo(
    () =>
      WINDOW_PRESETS.map((preset) => ({
        ...preset,
        window: buildReservationWindowFromOffsets({
          referenceDate,
          pastDays: preset.pastDays,
          futureDays: preset.futureDays,
          maxRangeDays: MAX_RESERVATION_WINDOW_DAYS,
        }),
      })),
    [referenceDate],
  );

  const handleSelectPreset = (window: ReservationWindow) => {
    onSelectWindow(window);
    setOpen(false);
  };

  const handleApplyCustom = () => {
    if (!customStartDate || !customEndDate) return;

    const window = buildReservationWindow({
      startIso: format(customStartDate, "yyyy-MM-dd"),
      endIso: format(customEndDate, "yyyy-MM-dd"),
      referenceDate,
      maxRangeDays: MAX_RESERVATION_WINDOW_DAYS,
    });

    onSelectWindow(window);
    setOpen(false);
    setViewMode("presets");
  };

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      setViewMode("presets");
    } else {
      setReferenceDate(new Date());
      setCustomStartDate(parseISO(startIso));
      setCustomEndDate(parseISO(endIso));
    }
  };

  const viewDescription = viewMode === "presets"
    ? "Escolha um período predefinido ou selecione datas customizadas."
    : `Selecione as datas de início e fim (máx. ${MAX_RESERVATION_WINDOW_DAYS} dias).`;

  const trigger = (
    <Button
      variant="outline"
      size="sm"
      className="gap-2 rounded-full border-ink-200 bg-white text-ink-600 hover:border-ink-300"
    >
      <CalendarDays className="h-4 w-4 text-ink-500" />
      <span className="text-xs font-semibold">Janela</span>
      <span className="hidden text-xs text-ink-500 sm:inline">
        {formatDisplayDate(startIso)} - {formatDisplayDate(endIso)}
      </span>
    </Button>
  );

  const content = (
    <ReservationWindowContent
      viewMode={viewMode}
      setViewMode={setViewMode}
      presets={presets}
      currentWindow={currentWindow}
      handleSelectPreset={handleSelectPreset}
      customStartDate={customStartDate}
      setCustomStartDate={setCustomStartDate}
      customEndDate={customEndDate}
      setCustomEndDate={setCustomEndDate}
      handleApplyCustom={handleApplyCustom}
      referenceDate={referenceDate}
    />
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={handleOpenChange}>
        <DrawerTrigger asChild>{trigger}</DrawerTrigger>
        <DrawerContent className="max-h-[85vh]">
          <div className="overflow-y-auto px-4 pb-8">
            <DrawerHeader className="px-0 pt-6">
              <DrawerTitle>Selecionar janela</DrawerTitle>
              <DrawerDescription>{viewDescription}</DrawerDescription>
            </DrawerHeader>
            {content}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className={cn(
        "max-w-sm sm:max-w-md",
        viewMode === "custom" && "md:max-w-2xl"
      )}>
        <DialogHeader className="space-y-1">
          <DialogTitle>Selecionar janela</DialogTitle>
          <DialogDescription>{viewDescription}</DialogDescription>
        </DialogHeader>
        {content}
      </DialogContent>
    </Dialog>
  );
}

interface ReservationWindowContentProps {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  presets: { id: string; label: string; isDefault?: boolean; window: ReservationWindow }[];
  currentWindow: ReservationWindow;
  handleSelectPreset: (window: ReservationWindow) => void;
  customStartDate: Date | undefined;
  setCustomStartDate: (date: Date | undefined) => void;
  customEndDate: Date | undefined;
  setCustomEndDate: (date: Date | undefined) => void;
  handleApplyCustom: () => void;
  referenceDate: Date;
}

function ReservationWindowContent({
  viewMode,
  setViewMode,
  presets,
  currentWindow,
  handleSelectPreset,
  customStartDate,
  setCustomStartDate,
  customEndDate,
  setCustomEndDate,
  handleApplyCustom,
  referenceDate,
}: ReservationWindowContentProps) {
  // ISO strings for native inputs (mobile)
  const customStartIso = customStartDate ? format(customStartDate, "yyyy-MM-dd") : "";
  const customEndIso = customEndDate ? format(customEndDate, "yyyy-MM-dd") : "";

  // Handle native input changes (mobile)
  const handleNativeStartChange = (value: string) => {
    if (!value) return;
    const date = parseISO(value);
    setCustomStartDate(date);
    // Reset end if now invalid
    if (customEndDate && customEndDate < date) {
      setCustomEndDate(undefined);
    }
  };

  const handleNativeEndChange = (value: string) => {
    if (!value) return;
    setCustomEndDate(parseISO(value));
  };

  // Handle calendar selection (desktop)
  const handleCalendarStartSelect = (date: Date | undefined) => {
    setCustomStartDate(date);
    if (date && customEndDate && customEndDate < date) {
      setCustomEndDate(undefined);
    }
  };

  const customRangeDays = useMemo(() => {
    if (!customStartDate || !customEndDate) return 0;
    return differenceInCalendarDays(customEndDate, customStartDate);
  }, [customStartDate, customEndDate]);

  const isCustomRangeValid =
    customStartDate &&
    customEndDate &&
    customRangeDays > 0 &&
    customRangeDays <= MAX_RESERVATION_WINDOW_DAYS;

  // Max end date based on start (for validation)
  const maxEndDate = useMemo(() => {
    if (!customStartDate) return undefined;
    return addDays(customStartDate, MAX_RESERVATION_WINDOW_DAYS);
  }, [customStartDate]);

  if (viewMode === "presets") {
    return (
      <div className="space-y-3">
        <div className="grid gap-2">
          {presets.map((preset) => {
            const isActive = areReservationWindowsEqual(currentWindow, preset.window);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.window)}
                aria-pressed={isActive}
                className={cn(
                  "rounded-2xl border p-3 text-left transition",
                  isActive
                    ? "border-brand-500 bg-brand-50"
                    : "border-ink-200 hover:border-ink-300 hover:bg-ink-50"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink-800">{preset.label}</span>
                  {preset.isDefault ? (
                    <Badge
                      className={cn(
                        "border border-ink-200 bg-white text-ink-600",
                        isActive && "border-brand-200 bg-brand-100 text-brand-700"
                      )}
                    >
                      Padrão
                    </Badge>
                  ) : null}
                </div>
                <div className="mt-1 text-xs text-ink-500">
                  {formatDisplayDate(preset.window.startIso)} -{" "}
                  {formatDisplayDate(preset.window.endIso)}
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setViewMode("custom")}
          className="flex w-full items-center justify-between rounded-2xl border border-dashed border-ink-300 p-3 text-left transition hover:border-ink-400 hover:bg-ink-50"
        >
          <div>
            <span className="text-sm font-semibold text-ink-800">Datas customizadas</span>
            <p className="mt-0.5 text-xs text-ink-500">Selecione um intervalo específico</p>
          </div>
          <ChevronRight className="h-4 w-4 text-ink-400" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Mobile: Native date inputs */}
      <div className="space-y-3 md:hidden">
        <div className="space-y-2">
          <Label htmlFor="custom-start-mobile" className="text-sm font-medium text-ink-700">
            Data inicial
          </Label>
          <Input
            id="custom-start-mobile"
            type="date"
            value={customStartIso}
            onChange={(e) => handleNativeStartChange(e.target.value)}
            className="w-full"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="custom-end-mobile" className="text-sm font-medium text-ink-700">
            Data final
          </Label>
          <Input
            id="custom-end-mobile"
            type="date"
            value={customEndIso}
            min={customStartIso}
            onChange={(e) => handleNativeEndChange(e.target.value)}
            className="w-full"
          />
        </div>
      </div>

      {/* Desktop: Dual calendars side by side */}
      <div className="hidden md:grid md:grid-cols-2 md:gap-6">
        <div className="space-y-2">
          <Label className="text-sm font-medium text-ink-700">Data inicial</Label>
          <Calendar
            mode="single"
            selected={customStartDate}
            onSelect={handleCalendarStartSelect}
            locale={ptBR}
            className="rounded-xl border p-3"
            classNames={{
              months: "flex flex-col",
              month: "space-y-4",
              caption: "flex justify-center pt-1 relative items-center",
              caption_label: "text-sm font-medium text-ink-800",
              nav: "space-x-1 flex items-center",
              nav_button: "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100 inline-flex items-center justify-center rounded-md border border-ink-200 hover:bg-ink-50",
              nav_button_previous: "absolute left-1",
              nav_button_next: "absolute right-1",
              table: "w-full border-collapse space-y-1",
              head_row: "flex",
              head_cell: "text-ink-500 rounded-md w-9 font-normal text-[0.8rem]",
              row: "flex w-full mt-2",
              cell: "h-9 w-9 text-center text-sm p-0 relative focus-within:relative focus-within:z-20",
              day: "h-9 w-9 p-0 font-normal aria-selected:opacity-100 rounded-md hover:bg-ink-100 inline-flex items-center justify-center",
              day_selected: "bg-brand-500 text-white hover:bg-brand-600",
              day_today: "bg-ink-100 text-ink-900",
              day_outside: "text-ink-300 opacity-50",
              day_disabled: "text-ink-300 opacity-50",
            }}
          />
        </div>

        <div className="space-y-2">
          <Label className="text-sm font-medium text-ink-700">Data final</Label>
          <Calendar
            mode="single"
            selected={customEndDate}
            onSelect={setCustomEndDate}
            disabled={(date) => {
              if (!customStartDate) return true;
              if (date < customStartDate) return true;
              if (maxEndDate && date > maxEndDate) return true;
              return false;
            }}
            locale={ptBR}
            className="rounded-xl border p-3"
            classNames={{
              months: "flex flex-col",
              month: "space-y-4",
              caption: "flex justify-center pt-1 relative items-center",
              caption_label: "text-sm font-medium text-ink-800",
              nav: "space-x-1 flex items-center",
              nav_button: "h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100 inline-flex items-center justify-center rounded-md border border-ink-200 hover:bg-ink-50",
              nav_button_previous: "absolute left-1",
              nav_button_next: "absolute right-1",
              table: "w-full border-collapse space-y-1",
              head_row: "flex",
              head_cell: "text-ink-500 rounded-md w-9 font-normal text-[0.8rem]",
              row: "flex w-full mt-2",
              cell: "h-9 w-9 text-center text-sm p-0 relative focus-within:relative focus-within:z-20",
              day: "h-9 w-9 p-0 font-normal aria-selected:opacity-100 rounded-md hover:bg-ink-100 inline-flex items-center justify-center",
              day_selected: "bg-brand-500 text-white hover:bg-brand-600",
              day_today: "bg-ink-100 text-ink-900",
              day_outside: "text-ink-300 opacity-50",
              day_disabled: "text-ink-300 opacity-50",
            }}
          />
        </div>
      </div>

      {/* Range summary */}
      {customStartDate && customEndDate && (
        <div
          className={cn(
            "rounded-xl p-3 text-center text-sm",
            isCustomRangeValid ? "bg-brand-50 text-brand-700" : "bg-danger/10 text-danger"
          )}
        >
          {customRangeDays > 0 ? (
            <>
              <span className="font-semibold">{customRangeDays}</span> dias selecionados
              {customRangeDays > MAX_RESERVATION_WINDOW_DAYS && (
                <span className="block text-xs mt-1">
                  Máximo permitido: {MAX_RESERVATION_WINDOW_DAYS} dias
                </span>
              )}
            </>
          ) : (
            <span>A data final deve ser posterior à inicial</span>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 pt-2">
        <Button variant="outline" className="flex-1 rounded-full" onClick={() => setViewMode("presets")}>
          Voltar
        </Button>
        <Button className="flex-1 rounded-full" disabled={!isCustomRangeValid} onClick={handleApplyCustom}>
          Aplicar
        </Button>
      </div>
    </div>
  );
}
