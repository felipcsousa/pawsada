'use client';

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useOnboardingStatus } from "@/hooks/useOnboardingStatus";
import { fetchHotelByOwner, hotelKeys, updateHotel, uploadHotelCover, uploadHotelLogo } from "@/domains/hotels";
import { extractDominantColor } from "@/lib/utils/extractDominantColor";
import type { HotelRecord } from "@/domains/hotels";
import { useOnboardingExperience } from "@/contexts/OnboardingExperienceContext";
import { format } from "date-fns";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Copy, ExternalLink, Eye, EyeOff, Loader2, Shield, Sparkles, ImagePlus, Palette } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerDescription, DrawerFooter } from "@/components/ui/drawer";
import { useIsMobile } from "@/hooks/use-mobile";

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
  logo_url: string | null;
  accent_color: string | null;
};

const PublicPageSettings = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { openOnboardingModal } = useOnboardingExperience();
  const { refetch: refetchOnboardingStatus } = useOnboardingStatus();
  const [formState, setFormState] = useState<FormState | null>(null);
  const isMobile = useIsMobile();
  const [pendingAction, setPendingAction] = useState<"remove-logo" | "unpublish" | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);

  const { data: hotel, isLoading } = useQuery<HotelRecord | null>({
    queryKey: hotelKeys.byOwner(user?.id),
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
        logo_url: hotel.logo_url,
        accent_color: hotel.accent_color,
      });
    }
  }, [hotel]);

  const mutation = useMutation({
    mutationFn: (updates: Partial<FormState>) => updateHotel(hotel!.id, updates),
    onSuccess: (data: HotelRecord | null) => {
      queryClient.setQueryData(hotelKeys.byOwner(user?.id), data);
      setFormState((prev) => prev ? { ...prev, ...data } : prev);
      triggerDebouncedToast();
    },
    onError: (error) => {
      toast({
        title: "Erro ao salvar",
        description: error instanceof Error ? error.message : "Tente novamente.",
        variant: "destructive",
      });
    },
  });

  // Debounced toast - shows "Alterações salvas" after 2s of inactivity
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggerDebouncedToast = useCallback(() => {
    if (toastTimeoutRef.current) {
      clearTimeout(toastTimeoutRef.current);
    }
    toastTimeoutRef.current = setTimeout(() => {
      toast({ title: "Alterações salvas", duration: 2000 });
    }, 2000);
  }, [toast]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
    };
  }, []);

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
    if (!hotel || !user || !e.target.files?.length) return;
    const file = e.target.files[0];
    try {
      toast({ title: "Enviando imagem...", description: "Aguarde um momento." });
      const updatedCoverUrl = await uploadHotelCover(file, user.id, hotel.slug);

      setFormState((prev) => (prev ? { ...prev, cover_image_url: updatedCoverUrl } : prev));
      mutation.mutate({ cover_image_url: updatedCoverUrl });

      toast({ title: "Capa atualizada com sucesso!" });
    } catch (error) {
      toast({
        title: "Erro no envio",
        description: "Não foi possível enviar a imagem. Tente novamente.",
        variant: "destructive"
      });
    }
  };

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!hotel || !user || !e.target.files?.length) return;
    const file = e.target.files[0];

    let extractedColor: string | null = null;

    try {
      toast({ title: "Enviando logomarca...", description: "Aguarde um momento." });

      const previewUrl = URL.createObjectURL(file);
      try {
        extractedColor = await extractDominantColor(previewUrl);
      } catch {
        extractedColor = null;
      } finally {
        URL.revokeObjectURL(previewUrl);
      }

      const updatedLogoUrl = await uploadHotelLogo(file, user.id, hotel.slug);

      setFormState((prev) => (prev ? {
        ...prev,
        logo_url: updatedLogoUrl,
        accent_color: extractedColor ?? prev.accent_color,
      } : prev));

      mutation.mutate({
        logo_url: updatedLogoUrl,
        ...(extractedColor ? { accent_color: extractedColor } : {}),
      });

      toast({
        title: "Logomarca atualizada com sucesso!",
        description: extractedColor ? "Cor de destaque aplicada automaticamente." : undefined,
      });
    } catch (error) {
      toast({
        title: "Erro no envio",
        description: "Não foi possível enviar a logomarca. Tente novamente.",
        variant: "destructive"
      });
    }
  };

  const handleRemoveLogo = () => {
    setPendingAction("remove-logo");
  };

  const confirmRemoveLogo = () => {
    if (!hotel) return;
    setFormState((prev) => (prev ? { ...prev, logo_url: null } : prev));
    mutation.mutate({ logo_url: null });
    setPendingAction(null);
  };

  const handlePublishToggle = () => {
    if (!hotel) return;
    const newPublishedState = !hotel.is_published;
    setIsPublishing(true);
    queryClient.setQueryData(hotelKeys.byOwner(user?.id), { ...hotel, is_published: newPublishedState });
    updateHotel(hotel.id, { is_published: newPublishedState } as Parameters<typeof updateHotel>[1])
      .then(async (updatedHotel) => {
        queryClient.setQueryData(
          hotelKeys.byOwner(user?.id),
          updatedHotel ?? { ...hotel, is_published: newPublishedState },
        );
        try {
          await refetchOnboardingStatus();
        } catch {
          // Keep the persisted publish state even if the onboarding refresh fails.
        }
        toast({
          title: newPublishedState ? "Página publicada!" : "Página despublicada",
          description: newPublishedState ? "Sua página está visível para visitantes." : "Sua página não está mais visível.",
        });
      })
      .catch(() => {
        queryClient.setQueryData(hotelKeys.byOwner(user?.id), hotel);
        toast({ title: "Erro ao atualizar", variant: "destructive" });
      })
      .finally(() => {
        setIsPublishing(false);
      });
  };

  const confirmUnpublish = () => {
    handlePublishToggle();
    setPendingAction(null);
  };

  if (!user) {
    return null;
  }

  if (isLoading) {
    return (
      <Card className="flex items-center gap-3 border-ink-200 px-4 py-3">
        <Loader2 className="h-5 w-5 animate-spin text-brand-400" />
        <span className="text-sm text-ink-600">Carregando página pública...</span>
      </Card>
    );
  }

  if (!hotel) {
    return (
      <Card className="space-y-3 border-ink-200 p-6">
        <h2 className="text-xl font-semibold text-ink-900">Página pública</h2>
        <p className="text-sm text-ink-600">
          Nenhum hotel encontrado para sua conta. Complete o onboarding para criar sua página pública.
        </p>
        <Button className="rounded-full" onClick={openOnboardingModal}>
          Completar cadastro
        </Button>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-ink-900">Página Pública</h1>
              <Badge variant={hotel.is_published ? "default" : "secondary"} className="text-xs">
                {hotel.is_published ? "Publicada" : "Rascunho"}
              </Badge>
            </div>
            <p className="text-sm text-ink-500">Gerencie como seu hotel é visto pelos visitantes.</p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              size="sm"
              variant={hotel.is_published ? "outline" : "default"}
              className="rounded-full shadow-sm gap-2"
              disabled={isPublishing}
              onClick={() => {
                if (hotel.is_published) {
                  setPendingAction("unpublish");
                  return;
                }
                handlePublishToggle();
              }}
            >
              {isPublishing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : hotel.is_published ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
              {isPublishing ? "Atualizando..." : hotel.is_published ? "Despublicar" : "Publicar"}
            </Button>
            {publicUrl && hotel.is_published && (
              <Button size="sm" variant="outline" asChild className="rounded-full shadow-sm">
                <a href={publicUrl} target="_blank" rel="noreferrer">
                  <ExternalLink className="mr-2 h-3.5 w-3.5" />
                  Visualizar
                </a>
              </Button>
            )}
          </div>
        </div>

        {publicUrl && (
          <div className="flex items-center gap-2 rounded-lg bg-ink-50 px-3 py-2 text-sm text-ink-600 w-fit">
            <span className="truncate max-w-xs md:max-w-md font-mono text-xs">{publicUrl}</span>
            <Button
              size="icon"
              variant="ghost"
              className="h-6 w-6 text-ink-400 hover:text-ink-600 rounded-full"
              onClick={async () => {
                await navigator.clipboard.writeText(publicUrl);
                toast({ title: "Link copiado" });
              }}
              aria-label="Copiar link da página pública"
            >
              <Copy className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </header>

      {formState && (
        <div className="grid gap-8 lg:gap-6 lg:grid-cols-[1fr_320px] items-start">
          {/* Main Column */}
          <div className="space-y-8 lg:space-y-6">
            {/* Card: Personalização Visual */}
            <Card className="overflow-hidden border-none shadow-sm ring-1 ring-ink-100">
              <div className="bg-ink-50/50 px-6 py-4 border-b border-ink-100/50 flex items-center gap-3">
                <div className="p-2 bg-white rounded-lg shadow-sm ring-1 ring-ink-100/50">
                  <Palette className="h-4 w-4 text-brand-500" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-ink-900">Aparência</h2>
                  <p className="text-xs text-ink-500">Customize o visual da sua página.</p>
                </div>
              </div>

              <div className="p-6 space-y-8">
                {/* Logo - First (Brand Identity) */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="text-sm font-medium text-ink-900">Logomarca</label>
                    {formState.logo_url && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 text-xs text-danger-500 hover:text-danger-700"
                        onClick={handleRemoveLogo}
                      >
                        Remover
                      </Button>
                    )}
                  </div>

                  <div className="group relative w-full rounded-xl border border-dashed border-ink-200 bg-ink-50/40 p-6 transition-colors hover:border-brand-300">
                    {formState.logo_url ? (
                      <div className="flex items-center gap-4">
                        <div className="h-20 w-20 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-ink-100">
                          <img
                            src={formState.logo_url}
                            alt="Logomarca do hotel"
                            className="h-full w-full object-contain rounded-md"
                          />
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-ink-700">Logomarca enviada</p>
                          <p className="text-xs text-ink-400">A cor principal é aplicada automaticamente.</p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-4">
                        <div className="h-16 w-16 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-ink-100 flex items-center justify-center">
                          <ImagePlus className="h-5 w-5 text-brand-300" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-ink-600">Nenhuma logomarca definida</p>
                          <p className="text-xs text-ink-400">PNG ou JPG, até 1MB (quadrada é ideal).</p>
                        </div>
                      </div>
                    )}

                    <div className="absolute inset-0 flex items-center justify-center bg-black/30 md:bg-transparent opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                      <label className="cursor-pointer">
                        <span className="px-4 py-2 bg-white text-ink-900 text-sm font-semibold rounded-full shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all flex items-center gap-2">
                          <ImagePlus className="h-4 w-4" />
                          {formState.logo_url ? "Trocar logomarca" : "Enviar logomarca"}
                        </span>
                        <input
                          type="file"
                          className="hidden"
                          accept="image/*"
                          onChange={handleUploadLogo}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                {/* Cover Photo - Second */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <label className="text-sm font-medium text-ink-900">Foto de Capa</label>
                    {formState.cover_image_url && (
                      <Button variant="ghost" size="sm" className="h-11 md:h-6 text-xs text-danger-500 hover:text-danger-700" onClick={() => {/* logic to remove? */ }}>Remover</Button>
                    )}
                  </div>

                  <div className="group relative w-full h-48 rounded-xl overflow-hidden bg-ink-50 ring-1 ring-ink-200 transition-all hover:ring-brand-300">
                    {formState.cover_image_url ? (
                      <img
                        src={formState.cover_image_url}
                        alt="Capa do hotel"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-brand-50 via-white to-ink-50 flex flex-col items-center justify-center text-ink-400 gap-2">
                        <div className="p-3 bg-white rounded-full shadow-sm ring-1 ring-ink-100">
                          <ImagePlus className="h-6 w-6 text-brand-300" />
                        </div>
                        <p className="text-sm font-medium text-ink-500">Nenhuma capa definida</p>
                      </div>
                    )}

                    {/* Hover Overlay - always visible on mobile */}
                    <div className="absolute inset-0 bg-black/30 md:bg-black/0 md:group-hover:bg-black/10 transition-colors flex items-center justify-center">
                      <label className="cursor-pointer opacity-100 md:opacity-0 md:group-hover:opacity-100 md:translate-y-2 md:group-hover:translate-y-0 transition-all duration-300">
                        <span className="px-4 py-2 bg-white text-ink-900 text-sm font-semibold rounded-full shadow-lg hover:shadow-xl hover:scale-105 active:scale-95 transition-all flex items-center gap-2">
                          <ImagePlus className="h-4 w-4" />
                          {formState.cover_image_url ? "Trocar imagem" : "Enviar imagem"}
                        </span>
                        <input
                          type="file"
                          className="hidden"
                          accept="image/*"
                          onChange={handleUploadCover}
                        />
                      </label>
                    </div>
                  </div>
                  <p className="text-xs text-ink-400">Recomendado: 1200x400px. JPG ou PNG &lt; 2MB.</p>
                </div>

                {/* Accent Color */}
                <div className="grid sm:grid-cols-[1fr_auto] gap-4 items-start">
                  <div className="space-y-1">
                    <label htmlFor="hotel-accent-color" className="text-sm font-medium text-ink-900">
                      Cor de Destaque
                    </label>
                    <p className="text-xs text-ink-500 max-w-sm">Esta cor será aplicada em botões principais, ícones e elementos de destaque na sua página pública.</p>
                  </div>
                  <div className="flex items-center gap-3 bg-ink-50 px-3 py-2 rounded-lg ring-1 ring-ink-200/50">
                    <div className="relative">
                      <div className="w-8 h-8 rounded-full shadow-sm ring-1 ring-black/10" style={{ backgroundColor: formState.accent_color || "#7C3AED" }} />
                      <Input
                        id="hotel-accent-color"
                        type="color"
                        value={formState.accent_color || "#7C3AED"}
                        onChange={(e) => setFormState(curr => curr ? ({ ...curr, accent_color: e.target.value }) : curr)}
                        onBlur={(e) => handleBlurField("accent_color", e.target.value)}
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                    </div>
                    <span className="text-xs font-mono text-ink-600 uppercase">{formState.accent_color || "#7C3AED"}</span>
                  </div>
                </div>
              </div>
            </Card>

            {/* Card: Informações e Requisitos */}
            <Card className="overflow-hidden border-none shadow-sm ring-1 ring-ink-100">
              <div className="bg-ink-50/50 px-6 py-4 border-b border-ink-100/50 flex items-center gap-3">
                <div className="p-2 bg-white rounded-lg shadow-sm ring-1 ring-ink-100/50">
                  <Sparkles className="h-4 w-4 text-brand-500" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-ink-900">Sobre o Hotel</h2>
                  <p className="text-xs text-ink-500">Descreva seu espaço e regras.</p>
                </div>
              </div>

              <div className="p-6 space-y-8">
                {/* Description */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <label htmlFor="hotel-description" className="text-sm font-medium text-ink-900">
                      Bio / Descrição
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase tracking-wider font-semibold text-ink-400">{formState.show_description_public ? "Visível" : "Oculto"}</span>
                      <Switch checked={formState.show_description_public} onCheckedChange={() => handleToggle("show_description_public")} />
                    </div>
                  </div>
                  <div className="relative">
                    <Textarea
                      id="hotel-description"
                      aria-describedby="hotel-description-counter"
                      value={formState.description}
                      onChange={(e) => setFormState(curr => curr ? ({ ...curr, description: e.target.value }) : curr)}
                      onBlur={(e) => handleBlurField("description", e.target.value)}
                      className="min-h-[140px] resize-none bg-ink-50/50 focus:bg-white transition-colors p-4 text-sm leading-relaxed"
                      placeholder="Ex: No Pet Paradise, seu melhor amigo é tratado como realeza..."
                      maxLength={500}
                    />
                    <div
                      id="hotel-description-counter"
                      className="absolute bottom-3 right-3 text-xs text-ink-400 font-mono bg-white/50 px-1 rounded-md"
                    >
                      {formState.description.length}/500
                    </div>
                  </div>
                </div>

                {/* Requirements */}
                <div className="space-y-4">
                  <label className="text-sm font-medium text-ink-900">Políticas de Segurança</label>
                  <div className="flex items-center justify-between p-4 rounded-xl border border-ink-200 bg-ink-50/30 hover:bg-ink-50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-brand-50 text-brand-600 rounded-lg">
                        <Shield className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-ink-900">Exigir Vacinas em dia</p>
                        <p className="text-xs text-ink-500">Exibe selo de "Ambiente Seguro" na página.</p>
                      </div>
                    </div>
                    <Switch checked={formState.requires_vaccination} onCheckedChange={() => handleToggle("requires_vaccination")} />
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* Sidebar Column */}
          <div className="space-y-6">
            <Card className="border-none shadow-sm ring-1 ring-ink-100 md:sticky md:top-24">
              <div className="px-5 py-4 border-b border-ink-100 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-ink-900">Contato & Horários</h3>
                {mutation.isPending && <Loader2 className="h-3 w-3 animate-spin text-brand-500" />}
              </div>

              <div className="p-5 space-y-6">
                {/* Contact Toggles */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <label className="text-sm font-medium text-ink-900 block">WhatsApp</label>
                      <span className="text-xs text-ink-400 block truncate max-w-[140px]">{hotel.whatsapp}</span>
                    </div>
                    <Switch checked={formState.show_whatsapp_public} onCheckedChange={() => handleToggle("show_whatsapp_public")} />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <label className="text-sm font-medium text-ink-900 block">E-mail</label>
                      <span className="text-xs text-ink-400 block truncate max-w-[140px]">{hotel.email}</span>
                    </div>
                    <Switch checked={formState.show_email_public} onCheckedChange={() => handleToggle("show_email_public")} />
                  </div>
                </div>

                <hr className="border-ink-100" />

                {/* Hours */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium text-ink-900">Horários</label>
                    <Switch checked={formState.show_hours_public} onCheckedChange={() => handleToggle("show_hours_public")} />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <span className="text-[10px] uppercase font-bold text-ink-400">Check-in</span>
                      <div className="bg-ink-50 px-3 py-2 rounded-lg text-sm font-mono text-ink-700 ring-1 ring-ink-200/50">
                        <input
                          type="time"
                          className="bg-transparent w-full outline-none"
                          value={formState.check_in_time}
                          onChange={(e) => setFormState(curr => curr ? ({ ...curr, check_in_time: e.target.value }) : curr)}
                          onBlur={(e) => handleBlurField("check_in_time", e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <span className="text-[10px] uppercase font-bold text-ink-400">Check-out</span>
                      <div className="bg-ink-50 px-3 py-2 rounded-lg text-sm font-mono text-ink-700 ring-1 ring-ink-200/50">
                        <input
                          type="time"
                          className="bg-transparent w-full outline-none"
                          value={formState.check_out_time}
                          onChange={(e) => setFormState(curr => curr ? ({ ...curr, check_out_time: e.target.value }) : curr)}
                          onBlur={(e) => handleBlurField("check_out_time", e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Internal Notes Footer */}
              <div className="bg-ink-50/50 p-4 border-t border-ink-100">
                <label className="text-xs font-medium text-ink-500 mb-2 block">Notas internas</label>
                <Textarea
                  className="min-h-[60px] text-xs bg-white resize-none border-ink-200"
                  placeholder="Lembretes para a equipe..."
                  value={formState.notes ?? ""}
                  onChange={(e) => setFormState(curr => curr ? ({ ...curr, notes: e.target.value }) : curr)}
                  onBlur={(e) => handleBlurField("notes", e.target.value)}
                />
              </div>
            </Card>
          </div>
        </div>
      )}

      {pendingAction && (
        isMobile ? (
          <Drawer open={!!pendingAction} onOpenChange={(open) => !open && setPendingAction(null)}>
            <DrawerContent>
              <DrawerHeader className="text-left">
                <DrawerTitle>
                  {pendingAction === "remove-logo" ? "Remover logomarca" : "Despublicar página"}
                </DrawerTitle>
                <DrawerDescription>
                  {pendingAction === "remove-logo"
                    ? "Tem certeza que deseja remover a logomarca? Você precisará enviar novamente depois."
                    : "Tem certeza que deseja despublicar sua página? Ela ficará invisível para visitantes."}
                </DrawerDescription>
              </DrawerHeader>
              <DrawerFooter>
                <Button variant="outline" onClick={() => setPendingAction(null)}>Cancelar</Button>
                <Button variant="destructive" onClick={pendingAction === "remove-logo" ? confirmRemoveLogo : confirmUnpublish}>
                  {pendingAction === "remove-logo" ? "Remover" : "Despublicar"}
                </Button>
              </DrawerFooter>
            </DrawerContent>
          </Drawer>
        ) : (
          <Dialog open={!!pendingAction} onOpenChange={(open) => !open && setPendingAction(null)}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>
                  {pendingAction === "remove-logo" ? "Remover logomarca" : "Despublicar página"}
                </DialogTitle>
                <DialogDescription>
                  {pendingAction === "remove-logo"
                    ? "Tem certeza que deseja remover a logomarca? Você precisará enviar novamente depois."
                    : "Tem certeza que deseja despublicar sua página? Ela ficará invisível para visitantes."}
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setPendingAction(null)}>Cancelar</Button>
                <Button variant="destructive" onClick={pendingAction === "remove-logo" ? confirmRemoveLogo : confirmUnpublish}>
                  {pendingAction === "remove-logo" ? "Remover" : "Despublicar"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )
      )}
    </div>
  );
};

export default PublicPageSettings;
