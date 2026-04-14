import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, RATE_LIMITS, getClientIp } from "@/lib/rateLimit";
import { createSupabaseServerClient } from "@/integrations/supabase/serverClient";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const EDGE_SECRET = process.env.EDGE_INTERNAL_FUNCTION_SECRET || "";

const ticketSchema = z.object({
  name: z.string().min(1, "Nome é obrigatório").max(100, "Nome muito longo"),
  email: z
    .string()
    .email("Email inválido")
    .max(255, "Email muito longo"),
  description: z
    .string()
    .min(1, "Descrição é obrigatória")
    .max(2000, "Descrição muito longa"),
  url: z.string().max(500).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const ip = getClientIp(request.headers);
    const limit = await checkRateLimit(ip, RATE_LIMITS.contactForm);

    if (!limit.success) {
      return NextResponse.json(
        { error: "Muitas solicitações. Tente novamente em breve." },
        { status: 429 },
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Payload inválido" }, { status: 400 });
    }

    const validation = ticketSchema.safeParse(body);

    if (!validation.success) {
      const errorMessage =
        validation.error.errors[0]?.message || "Dados inválidos";
      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    const { name, email, description, url } = validation.data;

    let userId: string | null = null;
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        userId = user.id;
      }
    } catch {
      // Not authenticated or session invalid — continue without userId
    }

    const userAgent = request.headers.get("user-agent") || undefined;

    const response = await fetch(
      `${SUPABASE_URL}/functions/v1/support-tickets`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          "Content-Type": "application/json",
          "x-edge-internal-secret": EDGE_SECRET,
        },
        body: JSON.stringify({
          name,
          email,
          description,
          userId,
          url,
          userAgent,
        }),
      },
    );

    if (!response.ok) {
      console.error("Erro na Edge Function:", response.status);
      return NextResponse.json(
        { error: "Erro ao processar ticket" },
        { status: 500 },
      );
    }

    const result = await response.json();
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("Erro ao processar ticket:", error);
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 },
    );
  }
}
