"use client";
import { useMemo, useState } from "react";
import { addDays } from "date-fns";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { DashboardHeader } from "./dashboard/DashboardHeader";
import { StatsHero } from "./dashboard/StatsHero";
import { KpiGrid } from "./dashboard/KpiGrid";
import { TimelineCarousel } from "./dashboard/TimelineCarousel";
import { ActivityFeed } from "./dashboard/ActivityFeed";
import { OccupancyChart } from "./dashboard/OccupancyChart";
import { toast } from "@/components/ui/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { fetchHotelByOwner } from "@/lib/supabase/hotels";
import { fetchWingsByHotel } from "@/lib/supabase/wings";
import { fetchReservations } from "@/lib/supabase/reservations";
import { buildWingCalendar } from "@/lib/capacity/capacityEngine";
import { type WingAvailabilityPayload } from "@/lib/reservations/newReservationHelpers";
import { NewReservationDrawer } from "./today/NewReservationDrawer";

// MOCK DATA - Substituir por dados reais da API depois
const MOCK_TIMELINE = [
  { id: "1", time: "14:00", type: "checkin" as const, petName: "Thor", tutorName: "Lia Fernandes", petSize: "M" },
  { id: "2", time: "15:30", type: "checkout" as const, petName: "Luna", tutorName: "Rafael Moura", petSize: "P" },
  { id: "3", time: "16:00", type: "checkin" as const, petName: "Milo", tutorName: "Bruna Lins", petSize: "G" },
  { id: "4", time: "18:00", type: "checkin" as const, petName: "Bob", tutorName: "Carlos Silva", petSize: "P" },
];

const MOCK_ACTIVITIES = [
  { id: "1", type: "success" as const, title: "Check-in confirmado", description: "Thor acabou de chegar", time: "Há 10 min" },
  { id: "2", type: "warning" as const, title: "Vacina Vencida", description: "Luna (Reserva #402) precisa atualizar a V10", time: "Há 30 min" },
  { id: "3", type: "message" as const, title: "Nova mensagem", description: "Bruna perguntou se pode trazer brinquedo", time: "Há 1h" },
  { id: "4", type: "info" as const, title: "Novo pedido", description: "Hospedagem para o fim de semana", time: "Há 2h" },
];

const MOCK_CHART_DATA = [
  { name: "Seg", ocupacao: 12, total: 20 },
  { name: "Ter", ocupacao: 15, total: 20 },
  { name: "Qua", ocupacao: 18, total: 20 },
  { name: "Qui", ocupacao: 14, total: 20 },
  { name: "Sex", ocupacao: 19, total: 20 },
  { name: "Sáb", ocupacao: 20, total: 20 },
  { name: "Dom", ocupacao: 16, total: 20 },
];

const CAPACITY_HORIZON_DAYS = 60;

const TodayDashboard = () => {
  const { user } = useAuth();
  const { toast: hookToast } = useToast();
  const queryClient = useQueryClient();
  const [isNewBookingOpen, setIsNewBookingOpen] = useState(false);

  const horizonStart = useMemo(() => new Date(), []);
  const availabilityStartIso = useMemo(() => horizonStart.toISOString().slice(0, 10), [horizonStart]);
  const availabilityEndIso = useMemo(
    () => addDays(horizonStart, CAPACITY_HORIZON_DAYS).toISOString().slice(0, 10),
    [horizonStart],
  );

  const { data: hotel } = useQuery({
    queryKey: ["hotel:owner", user?.id],
    queryFn: () => fetchHotelByOwner(user!.id),
    enabled: Boolean(user?.id),
  });

  const { data: wings = [] } = useQuery({
    queryKey: ["hotel:wings", hotel?.id],
    queryFn: () => fetchWingsByHotel(hotel!.id),
    enabled: Boolean(hotel?.id),
  });

  const { data: reservations = [] } = useQuery({
    queryKey: ["today:reservations", hotel?.id, availabilityStartIso, availabilityEndIso],
    queryFn: () =>
      fetchReservations({
        hotelId: hotel!.id,
        startDate: availabilityStartIso,
        endDate: availabilityEndIso,
        statuses: ["pending_owner_confirmation", "owner_contacted", "confirmed"],
      }),
    enabled: Boolean(hotel?.id),
  });

  const wingsWithAvailability = useMemo<WingAvailabilityPayload[]>(() => {
    if (!wings.length) return [];
    return wings.map((wing) => ({
      ...wing,
      availability: buildWingCalendar({
        wing,
        reservations,
        blockedPeriods: wing.blocked_periods ?? [],
        startDate: availabilityStartIso,
        endDate: availabilityEndIso,
        alertThreshold: hotel?.capacity_alert_threshold ?? 80,
      }),
    }));
  }, [wings, reservations, availabilityStartIso, availabilityEndIso, hotel?.capacity_alert_threshold]);

  const todayIso = availabilityStartIso;

  const overview = useMemo(() => {
    const checkins = reservations.filter(
      (reservation) => reservation.status === "confirmed" && reservation.check_in_date === todayIso,
    ).length;
    const checkouts = reservations.filter(
      (reservation) => reservation.status === "confirmed" && reservation.check_out_date === todayIso,
    ).length;
    const pending = reservations.filter((reservation) => reservation.status === "pending_owner_confirmation").length;
    const inHousePets = reservations
      .filter(
        (reservation) =>
          reservation.status === "confirmed" &&
          reservation.check_in_date <= todayIso &&
          reservation.check_out_date > todayIso,
      )
      .reduce((sum, reservation) => sum + reservation.pet_count, 0);
    const totalRevenue = reservations.reduce((sum, reservation) => sum + (reservation.total_amount ?? 0), 0);
    const totalCapacity = wings.reduce((sum, wing) => sum + (wing.max_pets ?? 0), 0);
    const occupancyRate = totalCapacity > 0 ? Math.min(100, Math.round((inHousePets / totalCapacity) * 100)) : 0;

    return {
      checkins,
      checkouts,
      pending,
      inHouse: inHousePets,
      revenue: totalRevenue,
      occupancy: occupancyRate,
      revenueVariation: 0,
    };
  }, [reservations, todayIso, wings]);

  const handleNewBooking = () => {
    if (!hotel) {
      hookToast({
        title: "Complete seu cadastro",
        description: "Cadastre as informações do hotel antes de criar reservas internas.",
        variant: "destructive",
      });
      return;
    }
    setIsNewBookingOpen(true);
  };

  const handleQuickCheckin = () => {
    toast({ title: "Check-in Rápido", description: "Modal de check-in rápido seria aberto aqui." });
  };

  const handleBookingCreated = () => {
    queryClient.invalidateQueries({ queryKey: ["today:reservations", hotel?.id, availabilityStartIso, availabilityEndIso] });
    queryClient.invalidateQueries({ queryKey: ["hotel:reservations"] });
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 pb-10 pt-6 lg:px-8 lg:py-10">

      {/* Header */}
      <DashboardHeader userName={hotel?.name ?? "Parceiro"} checkinsToday={overview.checkins} />

      {/* Top Section: Hero + KPI Grid */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
        {/* Hero Card takes 2 columns on desktop */}
        <StatsHero
          totalRevenue={overview.revenue}
          occupancyRate={overview.occupancy}
          variation={overview.revenueVariation}
          onNewBooking={handleNewBooking}
          onQuickCheckin={handleQuickCheckin}
        />

        {/* KPI Grid takes 1 column on desktop */}
        <div className="h-full">
          <KpiGrid
            checkins={overview.checkins}
            checkouts={overview.checkouts}
            pending={overview.pending}
            inHouse={overview.inHouse}
          />
        </div>
      </section>

      {/* Middle Section: Timeline */}
      <section className="-mx-4 px-4 lg:mx-0 lg:px-0">
        <TimelineCarousel items={MOCK_TIMELINE} />
      </section>

      {/* Bottom Section: Charts & Feed */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6">
        <div className="lg:col-span-2">
          <OccupancyChart data={MOCK_CHART_DATA} />
        </div>
        <div className="lg:col-span-1">
          <ActivityFeed activities={MOCK_ACTIVITIES} />
        </div>
      </section>

      <NewReservationDrawer
        open={isNewBookingOpen}
        onOpenChange={setIsNewBookingOpen}
        hotel={hotel}
        wings={wingsWithAvailability}
        availabilityStart={availabilityStartIso}
        availabilityEnd={availabilityEndIso}
        onCreated={handleBookingCreated}
      />
    </main>
  );
};

export default TodayDashboard;
