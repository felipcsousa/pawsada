import Image from "next/image";
import { unstable_cache } from "next/cache";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getSupabaseStaticClient } from "@/integrations/supabase/serverClient";
import type { Tables } from "@/integrations/supabase/types";
import type { WingWithRelations } from "@/lib/supabase/wings";
import type { ReservationRecord } from "@/lib/supabase/reservations";
import { buildWingCalendar } from "@/lib/capacity/capacityEngine";
import { getAvailabilityWindow } from "@/lib/reservations/availabilityWindow";
import ReservationWidget, { type WingAvailabilityPayload } from "@/views/public/ReservationWidget";
import {
  Building2,
  Check,
  Clock,
  Mail,
  MapPin,
  PawPrint,
  Phone,
  ShieldCheck,
  Star,
} from "lucide-react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

export const revalidate = 300;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await fetchHotel(slug);
  if (!data) return { title: "Hotel não encontrado" };
  return {
    title: `${data.name} - Pawsada`,
    description: data.description?.slice(0, 160) || `Reserve no ${data.name} via Pawsada.`,
    alternates: {
      canonical: `/hotel/${slug}`,
    },
    openGraph: {
      title: `${data.name} - Pawsada`,
      description: data.description?.slice(0, 160) || `Reserve no ${data.name}.`,
      images: data.cover_image_url ? [{ url: data.cover_image_url }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: `${data.name} - Pawsada`,
      description: data.description?.slice(0, 160) || `Reserve no ${data.name}.`,
      images: data.cover_image_url ? [data.cover_image_url] : undefined,
    },
  };
}

const fetchHotel = unstable_cache(async (slug: string) => {
  const { data, error } = await getSupabaseStaticClient()
    .from("hotels")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (error && error.code !== "PGRST116") {
    throw error;
  }

  return data as Tables<"hotels"> | null;
}, ["hotel-by-slug"], { revalidate });

const fetchWings = unstable_cache(async (hotelId: string) => {
  const { data, error } = await getSupabaseStaticClient()
    .from("hotel_wings")
    .select("*, special_rates:hotel_wing_special_rates(*), pricing_tiers:hotel_wing_pricing_tiers(*), blocked_periods:hotel_wing_blocked_periods(*)")
    .eq("hotel_id", hotelId)
    .eq("is_active", true)
    .order("max_pets", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as WingWithRelations[];
}, ["hotel-wings"], { revalidate });

type PublicAvailabilityRow = {
  wing_id: string;
  check_in_date: string;
  check_out_date: string;
  pet_count: number;
  status: string;
  hold_expires_at: string | null;
};

async function fetchReservations(
  hotelId: string,
  availabilityStartIso: string,
  availabilityEndIso: string,
) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (getSupabaseStaticClient() as any)
    .rpc("get_hotel_availability", {
      p_hotel_id: hotelId,
      p_start_date: availabilityStartIso,
      p_end_date: availabilityEndIso,
    });

  if (error) {
    throw error;
  }

  return (data ?? []) as PublicAvailabilityRow[];
}

const formatWhatsapp = (whatsapp: string) =>
  whatsapp.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");

const DOG_SIZE_LABELS: Record<string, string> = {
  small: "Pequeno",
  medium: "Médio",
  large: "Grande",
};

const formatDogSizes = (sizes: string[] | null | undefined): string => {
  if (!sizes?.length) return "Todos os portes";
  return sizes.map((s) => DOG_SIZE_LABELS[s] ?? s).join(", ");
};

const PublicHotelPage = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const { slug } = await params;
  const data = await fetchHotel(slug);

  if (!data) {
    notFound();
  }

  const { startIso: availabilityStartIso, endIso: availabilityEndIso } = getAvailabilityWindow();

  const [wings, reservations] = await Promise.all([
    fetchWings(data.id),
    fetchReservations(data.id, availabilityStartIso, availabilityEndIso),
  ]);

  const wingsWithAvailability: WingAvailabilityPayload[] = wings.map((wing) => ({
    ...wing,
    availability: buildWingCalendar({
      wing,
      reservations: reservations as unknown as ReservationRecord[],
      blockedPeriods: wing.blocked_periods ?? [],
      startDate: availabilityStartIso,
      endDate: availabilityEndIso,
      alertThreshold: data.capacity_alert_threshold ?? 80,
    }),
  }));

  const accentColor = data.accent_color || "#7C3AED";
  const address = data.address as {
    street: string;
    number: string;
    neighborhood: string;
    city: string;
    state: string;
    complement?: string;
  };

  return (
    <main className="min-h-screen bg-surface pb-32 md:pb-16 font-sans text-ink-900">
      <div className="relative h-[40vh] min-h-[300px] w-full bg-ink-900">
        {data?.cover_image_url ? (
          <div className="absolute inset-0">
            <Image
              src={data.cover_image_url}
              alt={`Capa do hotel ${data.name}`}
              fill
              className="object-cover opacity-80"
              sizes="100vw"
              priority
              placeholder="empty"
            />
          </div>
        ) : (
          <div
            className="flex h-full w-full items-center justify-center opacity-20"
            style={{
              background: `linear-gradient(135deg, ${accentColor} 0%, #000 100%)`,
            }}
          >
            <Building2 className="h-20 w-20 text-white" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        {data.logo_url && (
          <div className="absolute bottom-4 left-4 md:bottom-6 md:left-6">
            <div className="h-20 w-20 md:h-24 md:w-24 rounded-2xl bg-white/90 p-3 shadow-lg ring-1 ring-black/10 backdrop-blur">
              <div className="relative h-full w-full">
                <Image
                  src={data.logo_url}
                  alt={`Logomarca do hotel ${data.name}`}
                  fill
                  sizes="96px"
                  className="object-contain"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="container mx-auto max-w-5xl px-4 -mt-24 relative z-10">
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <Card className="p-6 md:p-8 rounded-3xl shadow-e3 border-none">
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary" className="bg-brand-50 text-brand-600 hover:bg-brand-100">
                    Hotel Parceiro
                  </Badge>
                  {data?.requires_vaccination && (
                    <Badge variant="outline" className="text-success border-success/30 bg-success/5">
                      <ShieldCheck className="mr-1 h-3 w-3" />
                      Vacinas verificadas
                    </Badge>
                  )}
                </div>

                <div>
                  <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-ink-900">
                    {data?.name}
                  </h1>
                  <div className="mt-2 flex items-center gap-2 text-ink-500">
                    <MapPin className="h-4 w-4 shrink-0" style={{ color: accentColor }} />
                    <p className="text-sm md:text-base">
                      {address.neighborhood}, {address.city} - {address.state}
                    </p>
                  </div>
                </div>
              </div>
            </Card>

            <Card className="p-6 md:p-8 rounded-3xl border-ink-100 shadow-sm">
              <h2 className="text-xl font-semibold mb-4">Sobre o espaço</h2>
              <div className="prose prose-ink max-w-none text-ink-600 leading-relaxed whitespace-pre-line">
                {data?.show_description_public && data?.description
                  ? data.description
                  : "O anfitrião ainda não adicionou uma descrição detalhada."}
              </div>
            </Card>

            <Card className="p-6 md:p-8 rounded-3xl border-ink-100 shadow-sm order-last lg:order-none">
              <h2 className="text-xl font-semibold mb-6">O que oferecemos</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {data?.accepts_dogs && (
                  <div className="flex flex-col gap-2 p-4 rounded-2xl bg-ink-50/50 hover:bg-ink-50 transition-colors">
                    <PawPrint className="h-6 w-6" style={{ color: accentColor }} />
                    <div>
                      <p className="font-medium text-ink-900">Cães</p>
                      <p className="text-xs text-ink-500 mt-1">
                        {formatDogSizes(data.dog_sizes)}
                      </p>
                    </div>
                  </div>
                )}

                {data?.accepts_cats && (
                  <div className="flex flex-col gap-2 p-4 rounded-2xl bg-ink-50/50 hover:bg-ink-50 transition-colors">
                    <PawPrint className="h-6 w-6" style={{ color: accentColor }} />
                    <div>
                      <p className="font-medium text-ink-900">Gatos</p>
                      <p className="text-xs text-ink-500 mt-1">Área exclusiva</p>
                    </div>
                  </div>
                )}

                {data?.requires_vaccination && (
                  <div className="flex flex-col gap-2 p-4 rounded-2xl bg-ink-50/50 hover:bg-ink-50 transition-colors">
                    <ShieldCheck className="h-6 w-6 text-success" />
                    <div>
                      <p className="font-medium text-ink-900">Vacinas em dia</p>
                      <p className="text-xs text-ink-500 mt-1">Obrigatório</p>
                    </div>
                  </div>
                )}

                {data?.show_hours_public && (
                  <div className="flex flex-col gap-2 p-4 rounded-2xl bg-ink-50/50 hover:bg-ink-50 transition-colors">
                    <Clock className="h-6 w-6" style={{ color: accentColor }} />
                    <div>
                      <p className="font-medium text-ink-900">Horários</p>
                      <p className="text-xs text-ink-500 mt-1">
                        {data.check_in_time?.slice(0, 5)} - {data.check_out_time?.slice(0, 5)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </Card>
          </div>

          <div className="lg:col-span-1">
            <div className="sticky top-24 space-y-6">
              <Card className="p-6 rounded-3xl border-ink-100 shadow-xl overflow-hidden relative space-y-6">

                <ReservationWidget
                  slug={data.slug}
                  wings={wingsWithAvailability}
                  availabilityStart={availabilityStartIso}
                  availabilityEnd={availabilityEndIso}
                  accentColor={accentColor}
                />

                <div className="space-y-3 rounded-2xl border border-ink-100 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                    Prefere falar direto?
                  </p>
                  {data?.show_whatsapp_public && (
                    <a
                      href={`https://wa.me/55${data.whatsapp.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold text-white shadow-md transition hover:opacity-90 active:scale-[0.98]"
                      style={{ backgroundColor: accentColor }}
                    >
                      <Phone className="h-4 w-4" />
                      Chamar no WhatsApp
                    </a>
                  )}

                  {data?.show_email_public && data.email && (
                    <a
                      href={`mailto:${data.email}`}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-ink-200 bg-white py-3 text-sm font-semibold text-ink-700 hover:bg-ink-50 transition"
                    >
                      <Mail className="h-4 w-4" />
                      Enviar E-mail
                    </a>
                  )}
                </div>

                <div className="space-y-3 text-sm">
                  <div className="flex items-start gap-3 text-ink-600">
                    <MapPin className="h-4 w-4 shrink-0 mt-0.5" style={{ color: accentColor }} />
                    <span>
                      {address.street}, {address.number} <br />
                      {address.complement && (
                        <span className="text-ink-400">
                          {address.complement}
                          <br />
                        </span>
                      )}
                      {address.neighborhood}, {address.city}-{address.state}
                    </span>
                  </div>
                </div>
              </Card>

              {data?.notes && (
                <div className="rounded-2xl bg-brand-50/50 p-4 border border-brand-100 text-sm text-ink-600">
                  <p className="flex items-center gap-2 font-medium text-brand-700 mb-2">
                    <Star className="h-4 w-4" /> Observações do Anfitrião
                  </p>
                  <p>{data.notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

export default PublicHotelPage;
