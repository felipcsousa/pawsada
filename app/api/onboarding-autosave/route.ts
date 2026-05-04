import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { buildHotelUpsertPayload, type HotelDraftInput } from "@/domains/hotels";
import type { Database } from "@/integrations/supabase/types";
import { hotelDraftSchema } from "@/lib/schemas/api";
import { checkRateLimit, getClientIp, RATE_LIMITS } from "@/lib/rateLimit";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function POST(request: NextRequest) {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error("Supabase URL/anon key não configurados para o autosave.");
  }
  
  const ip = getClientIp(request.headers);
  const limit = await checkRateLimit(ip, RATE_LIMITS.autosave);

  if (!limit.success) {
    return NextResponse.json(
      { error: "Muitas solicitações. Tente novamente em breve." },
      { status: 429 }
    );
  }

  const text = await request.text();
  if (!text) {
    return NextResponse.json({ error: "Payload ausente" }, { status: 400 });
  }

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Payload inválido" }, { status: 400 });
  }

  const validation = hotelDraftSchema.safeParse(json);

  if (!validation.success) {
    // Log detalhes apenas em desenvolvimento para debugging
    if (process.env.NODE_ENV === "development") {
      console.warn("Validation error:", validation.error.format());
    }
    return NextResponse.json(
      { error: "Dados inválidos" },
      { status: 400 }
    );
  }

  const payload = validation.data as HotelDraftInput;

  if (!payload.ownerId) {
    return NextResponse.json({ error: "ownerId é obrigatório" }, { status: 400 });
  }

  const supabase = createServerClient<Database>(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () =>
        request.cookies.getAll().map((cookie) => ({
          name: cookie.name,
          value: cookie.value,
        })),
      setAll: () => undefined,
    },
  });

  // Validate that authenticated user matches payload ownerId
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  if (payload.ownerId !== user.id) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 403 });
  }

  try {
    // Preserve published status for beacon/autosave payloads that were queued before publication.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: existingHotel, error: existingHotelError } = await (supabase as any)
      .from("hotels")
      .select("id,is_published,accent_color")
      .eq("owner_id", payload.ownerId)
      .maybeSingle();

    if (existingHotelError && existingHotelError.code !== "PGRST116") {
      throw existingHotelError;
    }

    const hasAccentColorUpdate = Object.prototype.hasOwnProperty.call(payload, "accentColor");

    const protectedPayload = {
      ...payload,
      id: payload.id ?? existingHotel?.id,
      isPublished: Boolean(payload.isPublished || existingHotel?.is_published),
      accentColor: hasAccentColorUpdate
        ? payload.accentColor ?? null
        : existingHotel?.accent_color ?? null,
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any)
      .from("hotels")
      .upsert(buildHotelUpsertPayload(protectedPayload), { onConflict: "owner_id" })
      .select()
      .maybeSingle();

    if (error) {
      throw error;
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Autosave error:", error);
    return NextResponse.json(
      { error: "Erro interno ao salvar draft" },
      { status: 500 },
    );
  }
}
