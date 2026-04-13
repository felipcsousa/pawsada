"use client";

import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import type { CalendarDayMetrics } from "../types";
import { ActionIndicator } from "./ActionIndicator";

interface CalendarMonthGridProps {
  days: CalendarDayMetrics[];
  onSelectDate: (isoDate: string) => void;
}

const weekdayHeaders = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sab"];

export function CalendarMonthGrid({ days, onSelectDate }: CalendarMonthGridProps) {
  return (
    <div className="w-full">
      {/* Weekday Headers */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {weekdayHeaders.map((header) => (
          <div
            key={header}
            className="text-center text-xs font-medium text-ink-500 py-2"
          >
            {header}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const ariaLabel = format(parseISO(day.isoDate), "dd/MM/yyyy", {
            locale: ptBR,
          });

          // Build accessible label with action info
          let fullAriaLabel = ariaLabel;
          if (day.isCurrentMonth) {
            const parts: string[] = [];

            // Pending actions
            if (day.totalActionableCount > 0) {
              const priorityText = day.primaryActionType
                ? ` ${day.primaryActionType === "pending"
                  ? "pendência"
                  : day.primaryActionType === "checkin"
                    ? "check-in"
                    : "check-out"
                }`
                : "";
              parts.push(`${day.totalActionableCount} ação${day.totalActionableCount > 1 ? "ões" : ""}${priorityText}`);
            }

            // Historical activity
            if (day.hasHistoricalActivity && day.completedActionsCount > 0) {
              parts.push(`${day.completedActionsCount} ação${day.completedActionsCount > 1 ? "ões" : ""} concluída${day.completedActionsCount > 1 ? "s" : ""}`);
            }

            if (parts.length > 0) {
              fullAriaLabel = `${ariaLabel}, ${parts.join(", ")}`;
            }
          }

          const hasStatusDots =
            day.checkins > 0 || day.checkouts > 0 || day.pendingCount > 0;

          return (
            <button
              key={day.isoDate}
              type="button"
              onClick={() => onSelectDate(day.isoDate)}
              aria-label={fullAriaLabel}
              tabIndex={0}
              className={cn(
                // Base styles - mobile first
                "relative flex flex-col items-center justify-start",
                "min-h-16 md:min-h-20",
                "p-1 md:p-2",
                "text-xs md:text-sm",
                "rounded-lg",
                "border border-transparent",
                "transition-colors",
                "focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-1",
                // Background based on state
                day.isCurrentMonth
                  ? "bg-white hover:bg-ink-25"
                  : "bg-ink-50/40 hover:bg-ink-50/60",
                // Selected state
                day.isSelected &&
                  "border-brand-500 ring-1 ring-brand-500 bg-white",
                // Today state
                day.isToday && "bg-brand-50 hover:bg-brand-100"
              )}
            >
              <span
                className={cn(
                  "font-medium",
                  day.isCurrentMonth ? "text-ink-900" : "text-ink-400"
                )}
              >
                {day.dayNumber}
              </span>

              {/* Action Indicator */}
              <ActionIndicator
                count={day.totalActionableCount}
                primaryType={day.primaryActionType}
                isCurrentMonth={day.isCurrentMonth}
                completedCount={day.completedActionsCount}
                hasHistoricalActivity={day.hasHistoricalActivity}
              />

              {/* Status Dots */}
              {hasStatusDots && (
                <div
                  data-testid="status-dots"
                  className="flex gap-0.5 mt-1 flex-wrap justify-center"
                >
                  {day.checkins > 0 && (
                    <span
                      className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-success-500"
                      aria-label={`${day.checkins} check-ins`}
                    />
                  )}
                  {day.checkouts > 0 && (
                    <span
                      className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-info-500"
                      aria-label={`${day.checkouts} check-outs`}
                    />
                  )}
                  {day.pendingCount > 0 && (
                    <span
                      className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-warning-500"
                      aria-label={`${day.pendingCount} pendentes`}
                    />
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
