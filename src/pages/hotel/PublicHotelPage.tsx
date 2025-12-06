import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { fetchHotelBySlug } from "@/lib/supabase/hotels";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Building2, MapPin, Phone, Mail, ShieldCheck, Clock, PawPrint, Star, Check } from "lucide-react";
import { useEffect } from "react";

const PublicHotelPage = () => {
  const { slug } = useParams<{ slug: string }>();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["hotel", slug],
    queryFn: async () => {
      if (!slug) return null;
      return fetchHotelBySlug(slug);
    },
    enabled: Boolean(slug),
  });

  // Apply accent color to document root for usage in CSS variables if needed, 
  // or just use inline styles for specific elements.
  // Using inline styles for buttons/icons is safer for single-page dynamic coloring.
  const accentColor = data?.accent_color || "#7C3AED"; // Default to violet if not set

  if (isLoading) {
    return (
      <main className="min-h-screen bg-surface pb-16">
        <Skeleton className="h-[40vh] w-full" />
        <div className="container mx-auto max-w-5xl px-4 -mt-20 relative z-10">
          <Skeleton className="h-40 w-full rounded-3xl" />
          <div className="grid gap-6 mt-6 md:grid-cols-3">
            <Skeleton className="h-64 md:col-span-2 rounded-3xl" />
            <Skeleton className="h-64 rounded-3xl" />
          </div>
        </div>
      </main>
    );
  }

  if (isError || !data) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col items-center justify-center gap-4 px-4 py-16 text-center">
        <p className="text-sm uppercase tracking-wide text-brand-400">Página pública</p>
        <h1 className="text-3xl font-bold text-ink-900">Hotel não encontrado</h1>
        <p className="text-base text-ink-500">Verifique o endereço ou peça um novo link ao hotel.</p>
      </main>
    );
  }

  const address = data.address as { street: string; number: string; neighborhood: string; city: string; state: string; complement?: string };
  const formattedWhatsapp = data.whatsapp.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");

  return (
    <main className="min-h-screen bg-surface pb-16 font-sans text-ink-900">
      {/* Hero Section */}
      <div className="relative h-[40vh] min-h-[300px] w-full bg-ink-900">
        {data.cover_image_url ? (
          <img
            src={data.cover_image_url}
            alt={`Capa do hotel ${data.name}`}
            className="h-full w-full object-cover opacity-80"
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center opacity-20"
            style={{
              background: `linear-gradient(135deg, ${accentColor} 0%, #000 100%)`
            }}
          >
            <Building2 className="h-20 w-20 text-white" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
      </div>

      <div className="container mx-auto max-w-5xl px-4 -mt-24 relative z-10">
        <div className="grid gap-6 lg:grid-cols-3">

          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">

            {/* Header Card */}
            <Card className="p-6 md:p-8 rounded-3xl shadow-e3 border-none">
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="secondary" className="bg-brand-50 text-brand-600 hover:bg-brand-100">
                    Hotel Parceiro
                  </Badge>
                  {data.requires_vaccination && (
                    <Badge variant="outline" className="text-success border-success/30 bg-success/5">
                      <ShieldCheck className="mr-1 h-3 w-3" />
                      Vacinas verificadas
                    </Badge>
                  )}
                </div>

                <div>
                  <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-ink-900">
                    {data.name}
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

            {/* About / Description */}
            <Card className="p-6 md:p-8 rounded-3xl border-ink-100 shadow-sm">
              <h2 className="text-xl font-semibold mb-4">Sobre o espaço</h2>
              <div className="prose prose-ink max-w-none text-ink-600 leading-relaxed whitespace-pre-line">
                {data.show_description_public && data.description
                  ? data.description
                  : "O anfitrião ainda não adicionou uma descrição detalhada."}
              </div>
            </Card>

            {/* Amenities / Details */}
            <Card className="p-6 md:p-8 rounded-3xl border-ink-100 shadow-sm">
              <h2 className="text-xl font-semibold mb-6">O que oferecemos</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {data.accepts_dogs && (
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-ink-50">
                    <div className="p-2 rounded-lg bg-white shadow-sm">
                      <PawPrint className="h-5 w-5" style={{ color: accentColor }} />
                    </div>
                    <div>
                      <p className="font-medium text-sm">Hospedagem de Cães</p>
                      <p className="text-xs text-ink-500 mt-0.5">
                        {data.dog_sizes?.length ? `Portes: ${data.dog_sizes.join(", ")}` : "Todos os portes"}
                      </p>
                    </div>
                  </div>
                )}

                {data.accepts_cats && (
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-ink-50">
                    <div className="p-2 rounded-lg bg-white shadow-sm">
                      <PawPrint className="h-5 w-5" style={{ color: accentColor }} />
                    </div>
                    <div>
                      <p className="font-medium text-sm">Hospedagem de Gatos</p>
                      <p className="text-xs text-ink-500 mt-0.5">Área separada e segura</p>
                    </div>
                  </div>
                )}

                {data.requires_vaccination && (
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-ink-50">
                    <div className="p-2 rounded-lg bg-white shadow-sm">
                      <ShieldCheck className="h-5 w-5 text-success" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">Segurança Sanitária</p>
                      <p className="text-xs text-ink-500 mt-0.5">Carteira de vacinação obrigatória</p>
                    </div>
                  </div>
                )}

                {data.show_hours_public && (
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-ink-50">
                    <div className="p-2 rounded-lg bg-white shadow-sm">
                      <Clock className="h-5 w-5" style={{ color: accentColor }} />
                    </div>
                    <div>
                      <p className="font-medium text-sm">Horários Flexíveis</p>
                      <p className="text-xs text-ink-500 mt-0.5">
                        Check-in: {data.check_in_time} • Sai: {data.check_out_time}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </Card>

          </div>

          {/* Sidebar / Sidebar Sticky */}
          <div className="lg:col-span-1">
            <div className="sticky top-6 space-y-4">
              <Card className="p-6 rounded-3xl border-ink-100 shadow-e2 overflow-hidden relative">
                <div className="absolute top-0 left-0 w-full h-1.5" style={{ backgroundColor: accentColor }} />

                <h3 className="font-semibold text-lg mb-1">Reserve sua estadia</h3>
                <p className="text-sm text-ink-500 mb-6">Entre em contato para verificar disponibilidade.</p>

                <div className="space-y-3">
                  {data.show_whatsapp_public && (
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

                  {data.show_email_public && data.email && (
                    <a
                      href={`mailto:${data.email}`}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-ink-200 bg-white py-3 text-sm font-semibold text-ink-700 hover:bg-ink-50 transition"
                    >
                      <Mail className="h-4 w-4" />
                      Enviar E-mail
                    </a>
                  )}
                </div>

                <hr className="my-6 border-ink-100" />

                <div className="space-y-3 text-sm">
                  <div className="flex items-start gap-3 text-ink-600">
                    <MapPin className="h-4 w-4 shrink-0 mt-0.5" style={{ color: accentColor }} />
                    <span>
                      {address.street}, {address.number} <br />
                      {address.complement && <span className="text-ink-400">{address.complement}<br /></span>}
                      {address.neighborhood}, {address.city}-{address.state}
                    </span>
                  </div>
                </div>

              </Card>

              {data.notes && (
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
