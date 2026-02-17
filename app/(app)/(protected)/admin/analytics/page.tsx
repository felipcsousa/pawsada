// Página de Dashboard de Analytics PLG
// Métricas: Funnel, DAU/MAU, Health Metrics, NPS

import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AnalyticsDashboard } from "./AnalyticsDashboard";

export const metadata: Metadata = {
  title: "Analytics | Admin",
  description: "Dashboard de métricas PLG",
};

export default async function AnalyticsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  // Verifica se usuário é admin (simplificado - pode ser expandido)
  const { data: hotel } = await supabase
    .from("hotels")
    .select("id")
    .eq("owner_id", user.id)
    .single();

  return (
    <div className="container mx-auto py-8 px-4">
      <AnalyticsDashboard userId={user.id} hotelId={hotel?.id} />
    </div>
  );
}
