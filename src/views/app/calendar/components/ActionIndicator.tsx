"use client";

import { cn } from "@/lib/utils";

interface ActionIndicatorProps {
  count: number;
  primaryType: 'pending' | 'checkin' | 'checkout' | null;
  isCurrentMonth: boolean;
  completedCount?: number;
  hasHistoricalActivity?: boolean;
}

export function ActionIndicator({ 
  count, 
  primaryType, 
  isCurrentMonth,
  completedCount = 0,
  hasHistoricalActivity = false,
}: ActionIndicatorProps) {
  // Show for current month when there are pending actions OR historical activity
  const hasPendingActions = count > 0 && primaryType;
  const shouldShow = isCurrentMonth && (hasPendingActions || hasHistoricalActivity);
  
  if (!shouldShow) {
    return null;
  }

  const colorClasses = {
    pending: "bg-warning-500",
    checkin: "bg-success-500",
    checkout: "bg-info-500",
  };

  const showBadge = count >= 3;
  const showHistoricalMarker = hasHistoricalActivity && !hasPendingActions;

  return (
    <div className="absolute top-0.5 right-0.5 md:top-1 md:right-1 flex items-center gap-0.5">
      {/* Primary dot - pending actions */}
      {hasPendingActions && (
        <span
          data-testid="action-dot"
          className={cn(
            "rounded-full",
            "w-1.5 h-1.5 md:w-2 md:h-2",
            colorClasses[primaryType]
          )}
          aria-hidden="true"
        />
      )}
      
      {/* Badge for 3+ pending actions */}
      {showBadge && (
        <span
          data-testid="action-badge"
          aria-label={`${count} ações pendentes`}
          className={cn(
            "flex items-center justify-center",
            "min-w-[14px] md:min-w-[16px]",
            "h-3 md:h-3.5",
            "px-0.5",
            "text-[9px] md:text-[10px]",
            "font-bold",
            "rounded-full",
            "bg-ink-900 text-white"
          )}
        >
          {count}
        </span>
      )}

      {/* Historical marker - small neutral dot for completed actions */}
      {showHistoricalMarker && (
        <span
          data-testid="historical-dot"
          aria-label={completedCount === 1 ? "1 ação concluída" : `${completedCount} ações concluídas`}
          className={cn(
            "rounded-full",
            "w-1.5 h-1.5 md:w-2 md:h-2",
            "bg-ink-400"
          )}
        />
      )}
    </div>
  );
}
