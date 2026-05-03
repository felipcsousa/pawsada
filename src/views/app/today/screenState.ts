import { useState, useEffect } from "react";
import type { ReservationRecord } from "@/domains/reservations";
import type { PendingStayAction } from "../reservations/types";

export function useTodayScreenState() {
  const [isNewBookingOpen, setIsNewBookingOpen] = useState(false);
  const [hasNewBookingOpened, setHasNewBookingOpened] = useState(false);
  const [isQuickCheckinOpen, setIsQuickCheckinOpen] = useState(false);
  const [hasQuickCheckinOpened, setHasQuickCheckinOpened] = useState(false);
  const [pendingStayAction, setPendingStayAction] = useState<PendingStayAction | null>(null);

  useEffect(() => {
    if (isNewBookingOpen && !hasNewBookingOpened) {
      setHasNewBookingOpened(true);
    }
  }, [isNewBookingOpen, hasNewBookingOpened]);

  useEffect(() => {
    if (isQuickCheckinOpen && !hasQuickCheckinOpened) {
      setHasQuickCheckinOpened(true);
    }
  }, [isQuickCheckinOpen, hasQuickCheckinOpened]);

  return {
    isNewBookingOpen,
    setIsNewBookingOpen,
    hasNewBookingOpened,
    isQuickCheckinOpen,
    setIsQuickCheckinOpen,
    hasQuickCheckinOpened,
    pendingStayAction,
    setPendingStayAction,
  };
}
