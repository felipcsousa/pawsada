import AppShell from "@/components/layouts/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { fetchHotelByOwner, updateHotel, uploadHotelCover } from "@/lib/supabase/hotels";
import { format } from "date-fns";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, ExternalLink, Loader2, Shield, Sparkles, ImagePlus, Palette, Upload } from "lucide-react";

type FormState = {
  show_whatsapp_public: boolean;
  show_email_public: boolean;
  show_hours_public: boolean;
  show_description_public: boolean;
  requires_vaccination: boolean;
  check_in_time: string;
  check_out_time: string;
  description: string;

  notes: string | null;
  cover_image_url: string | null;
  accent_color: string | null;
};

const PublicPageManager = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [formState, setFormState] = useState<FormState | null>(null);

  const { data: hotel, isLoading } = useQuery({
    queryKey: ["hotel:owner", user?.id],
    queryFn: () => fetchHotelByOwner(user!.id),
    enabled: Boolean(user?.id),
  });

  useEffect(() => {
    if (hotel) {
      setFormState({
        show_whatsapp_public: hotel.show_whatsapp_public,
        show_email_public: hotel.show_email_public,
        show_hours_public: hotel.show_hours_public,
        show_description_public: hotel.show_description_public,
        requires_vaccination: hotel.requires_vaccination,
        check_in_time: hotel.check_in_time,
        check_out_time: hotel.check_out_time,
        description: hotel.description,

        notes: hotel.notes,
        cover_image_url: hotel.cover_image_url,
        accent_color: hotel.accent_color,
      });
    }
  }, [hotel]);

  const mutation = useMutation({
    mutationFn: (updates: Partial<FormState>) => updateHotel(hotel!.id, updates),
    onSuccess: (data) => {
      queryClient.setQueryData(["hotel:owner", user?.id], data);
      setFormState((prev) => prev ? { ...prev, ...data } : prev);
      toast({ title: "Página atualizada" });
    },
    onError: (error) => {
      toast({
        title: "Erro ao salvar",
        description: error instanceof Error ? error.message : "Tente novamente.",
        variant: "destructive",
      });
    },
  });

  const publicUrl = useMemo(() => {
    if (!hotel) return null;
    return `${window.location.origin}/hotel/${hotel.slug}`;
  }, [hotel]);

  const handleToggle = (key: keyof FormState) => {
    if (!hotel) return;
    const next = !(formState as FormState)[key];
    setFormState((prev) => prev ? { ...prev, [key]: next } : prev);
    mutation.mutate({ [key]: next });
  };

  const handleBlurField = (key: keyof FormState, value: string) => {
    if (!hotel) return;
    mutation.mutate({ [key]: value });
  };

  const handleUploadCover = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!hotel || !e.target.files?.length) return;
    const file = e.target.files[0];
    try {
      toast({ title: "Enviando imagem...", description: "Aguarde um momento." });
      const publicUrl = await uploadHotelCover(file, user.id, hotel.slug);

      setFormState((prev) => (prev ? { ...prev, cover_image_url: publicUrl } : prev));
      mutation.mutate({ cover_image_url: publicUrl });

      toast({ title: "Capa atualizada com sucesso!" });
    } catch (error) {
      toast({
        title: "Erro no envio",
        description: "Não foi possível enviar a imagem. Tente novamente.",
        variant: "destructive"
      });
    }
  };

  if (!user) {
    return null;
  }

  if (isLoading) {
    return (
      <AppShell>
        <main className="mx-auto flex w-full max-w-3xl lg:max-w-6xl flex-1 flex-col px-4 lg:px-8 py-6 lg:py-8">
          <div className="flex items-center gap-3 text-ink-600">
            <Loader2 className="h-5 w-5 animate-spin text-brand-400" />
            <span>Carregando página pública...</span>
          </div>
        </main>
      </AppShell>
    );
  }

  if (!hotel) {
    return (
      <AppShell>
        <main className="mx-auto flex w-full max-w-3xl lg:max-w-6xl flex-1 flex-col px-4 lg:px-8 py-6 lg:py-8 gap-4">
          <h1 className="text-2xl font-semibold text-ink-900">Página pública</h1>
          <Card className="p-6">
            <p className="text-sm text-ink-600">
              Nenhum hotel encontrado para sua conta. Complete o onboarding para criar sua página pública.
            </p>
            <Button className="mt-4 rounded-full" href="/onboarding" asChild>
              <a>Ir para onboarding</a>
            </Button>
          </Card>
        </main>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <main className="mx-auto flex w-full max-w-3xl lg:max-w-6xl flex-1 flex-col px-4 lg:px-8 py-6 lg:py-8 gap-6">
        <header className="space-y-2">
          <p className="text-sm text-ink-400">Página pública</p>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold text-ink-900">{hotel.name}</h1>
            <Badge variant="outline">{hotel.is_published ? "Publicada" : "Rascunho"}</Badge>
            <span className="text-xs text-ink-400">
              Atualizado {format(new Date(hotel.updated_at), "dd/MM/yyyy HH:mm")}
            </span>
          </div>
          {publicUrl && (
            <div className="flex flex-wrap items-center gap-2 text-sm text-ink-600">
              <span className="rounded-full bg-surface-alt px-3 py-1">{publicUrl}</span>
              <Button
                size="sm"
                variant="outline"
                className="rounded-full"
                onClick={async () => {
                  await navigator.clipboard.writeText(publicUrl);
                  toast({ title: "Link copiado" });
                }}
              >
                <Copy className="mr-2 h-4 w-4" aria-hidden="true" />
                Copiar link
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="rounded-full"
                asChild
              >
                <a href={publicUrl} target="_blank" rel="noreferrer">
                  <ExternalLink className="mr-2 h-4 w-4" aria-hidden="true" />
                  Abrir página
                </a>
              </Button>
            </div>
          )}
        </header>

        {formState && (
          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="space-y-4 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-ink-900">Contato e horários</h2>
                  <p className="text-sm text-ink-500">Controle o que aparece para tutores.</p>
                </div>
                {mutation.isLoading && <Loader2 className="h-4 w-4 animate-spin text-brand-400" />}
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl border px-3 py-2">
                  <div>
                    <p className="text-sm font-medium text-ink-900">WhatsApp</p>
                    <p className="text-xs text-ink-500">{hotel.whatsapp}</p>
                  </div>
                  <Switch
                    checked={formState.show_whatsapp_public}
                    onCheckedChange={() => handleToggle("show_whatsapp_public")}
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl border px-3 py-2">
                  <div>
                    <p className="text-sm font-medium text-ink-900">E-mail</p>
                    <p className="text-xs text-ink-500">{hotel.email}</p>
                  </div>
                  <Switch
                    checked={formState.show_email_public}
                    onCheckedChange={() => handleToggle("show_email_public")}
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl border px-3 py-2">
                  <div>
                    <p className="text-sm font-medium text-ink-900">Exibir horários</p>
                    <p className="text-xs text-ink-500">
                      Check-in {formState.check_in_time} • Check-out {formState.check_out_time}
                    </p>
                  </div>
                  <Switch
                    checked={formState.show_hours_public}
                    onCheckedChange={() => handleToggle("show_hours_public")}
                  />
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <p className="text-xs text-ink-500 mb-1">Check-in</p>
                    <Input
                      type="time"
                      value={formState.check_in_time}
                      onChange={(e) => setFormState((prev) => prev ? { ...prev, check_in_time: e.target.value } : prev)}
                      onBlur={(e) => handleBlurField("check_in_time", e.target.value)}
                    />
                  </div>
                  <div>
                    <p className="text-xs text-ink-500 mb-1">Check-out</p>
                    <Input
                      type="time"
                      value={formState.check_out_time}
                      onChange={(e) => setFormState((prev) => prev ? { ...prev, check_out_time: e.target.value } : prev)}
                      onBlur={(e) => handleBlurField("check_out_time", e.target.value)}
                    />
                  </div>
                </div>
              </div>

            </Card>

            <Card className="space-y-4 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-ink-900">Personalização</h2>
                  <p className="text-sm text-ink-500">Aparência da sua página pública.</p>
                </div>
                <Palette className="h-4 w-4 text-brand-400" aria-hidden="true" />
              </div>

              <div className="space-y-3">

                {/* Cover Image */}
                <div className="space-y-2">
                  <p className="text-sm font-medium text-ink-900">Foto de Capa</p>
                  <div className="relative overflow-hidden rounded-xl border-2 border-dashed border-ink-200 bg-ink-50 transition hover:bg-ink-100">
                    {formState.cover_image_url ? (
                      <>
                        <img
                          src={formState.cover_image_url}
                          alt="Capa"
                          className="h-32 w-full object-cover opacity-80"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 transition hover:opacity-100">
                          <label className="cursor-pointer rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink-900 shadow-e2 hover:bg-ink-100">
                            Alterar foto
                            <input
                              type="file"
                              className="hidden"
                              accept="image/*"
                              onChange={handleUploadCover}
                            />
                          </label>
                        </div>
                      </>
                    ) : (
                      <label className="flex h-32 w-full cursor-pointer flex-col items-center justify-center gap-2 text-ink-500">
                        <ImagePlus className="h-8 w-8 text-ink-300" />
                        <span className="text-sm">Clique para enviar uma foto</span>
                        <input
                          type="file"
                          className="hidden"
                          accept="image/*"
                          onChange={handleUploadCover}
                        />
                      </label>
                    )}
                  </div>
                </div>

                {/* Accent Color */}
                <div className="space-y-2">
                  <p className="text-sm font-medium text-ink-900">Cor de Destaque</p>
                  <div className="flex items-center gap-3">
                    <div
                      className="h-10 w-10 rounded-full border border-ink-200 shadow-sm"
                      style={{ backgroundColor: formState.accent_color || "#7C3AED" }}
                    />
                    <div className="flex-1">
                      <Input
                        type="color"
                        value={formState.accent_color || "#7C3AED"}
                        onChange={(e) => {
                          const color = e.target.value;
                          setFormState((prev) => (prev ? { ...prev, accent_color: color } : prev));
                        }}
                        onBlur={(e) => handleBlurField("accent_color", e.target.value)}
                        className="h-10 w-full cursor-pointer p-1"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-ink-500">
                    Essa cor será usada em botões e ícones na sua página.
                  </p>
                </div>

              </div>
            </Card>


            <Card className="space-y-4 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-ink-900">Requisitos e descrição</h2>
                  <p className="text-sm text-ink-500">Controle de vacinação e texto exibido.</p>
                </div>
                <Shield className="h-4 w-4 text-brand-400" aria-hidden="true" />
              </div>

              <div className="flex items-center justify-between rounded-xl border px-3 py-2">
                <div>
                  <p className="text-sm font-medium text-ink-900">Exigir vacinas em dia</p>
                  <p className="text-xs text-ink-500">Tutores verão o aviso na página.</p>
                </div>
                <Switch
                  checked={formState.requires_vaccination}
                  onCheckedChange={() => handleToggle("requires_vaccination")}
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-ink-900">Descrição</p>
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-brand-400" aria-hidden="true" />
                    <Switch
                      checked={formState.show_description_public}
                      onCheckedChange={() => handleToggle("show_description_public")}
                    />
                  </div>
                </div>
                <Textarea
                  value={formState.description}
                  onChange={(e) => setFormState((prev) => prev ? { ...prev, description: e.target.value } : prev)}
                  onBlur={(e) => handleBlurField("description", e.target.value)}
                  className="min-h-[120px]"
                  maxLength={240}
                />
                <div className="flex items-center justify-between text-xs text-ink-400">
                  <span>{formState.description.length}/240</span>
                  <span>{formState.show_description_public ? "Visível publicamente" : "Oculta na página"}</span>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-sm font-medium text-ink-900">Notas internas</p>
                <Textarea
                  value={formState.notes ?? ""}
                  placeholder="Anotações sobre requisitos ou políticas internas."
                  onChange={(e) => setFormState((prev) => prev ? { ...prev, notes: e.target.value } : prev)}
                  onBlur={(e) => handleBlurField("notes", e.target.value)}
                  className="min-h-[90px]"
                  maxLength={240}
                />
                <p className="text-xs text-ink-400">Não aparece na página pública.</p>
              </div>
            </Card>
          </div>
        )
        }
      </main >
    </AppShell >
  );
};

export default PublicPageManager;
