// Edge Function para ingestão de eventos de analytics
// Suporta batch processing e validação básica

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

// CORS headers
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Eventos válidos do funnel de conversão
const VALID_FUNNEL_EVENTS = [
  "signup_started",
  "signup_completed",
  "onboarding_step_1",
  "onboarding_step_2",
  "onboarding_step_3",
  "onboarding_step_4",
  "first_pet_created",
  "first_reservation_created",
  "first_payment_received",
];

// Eventos de product analytics
const VALID_PRODUCT_EVENTS = [
  "feature_used",
  "time_spent",
  "error_occurred",
  "page_view",
  "session_started",
  "session_ended",
  "click",
];

const VALID_EVENTS = [...VALID_FUNNEL_EVENTS, ...VALID_PRODUCT_EVENTS];

// Schema de validação simples
interface AnalyticsEvent {
  event_name: string;
  event_version?: number;
  properties?: Record<string, unknown>;
  path?: string;
  referrer?: string;
  session_id?: string;
  client_event_id?: string;
  timestamp?: string;
}

function validateEvent(event: AnalyticsEvent): string | null {
  if (!event.event_name) {
    return "event_name is required";
  }
  
  if (!VALID_EVENTS.includes(event.event_name)) {
    return `Invalid event_name: ${event.event_name}. Must be one of: ${VALID_EVENTS.join(", ")}`;
  }
  
  // Validação específica por tipo de evento
  if (event.event_name === "feature_used" && !event.properties?.feature_name) {
    return "feature_used event requires properties.feature_name";
  }
  
  if (event.event_name === "time_spent" && !event.properties?.page) {
    return "time_spent event requires properties.page";
  }
  
  if (event.event_name === "error_occurred" && !event.properties?.error_type) {
    return "error_occurred event requires properties.error_type";
  }
  
  return null;
}

function hashIp(ip: string): string {
  // Simple hash para privacidade - em produção usar algo mais robusto
  let hash = 0;
  for (let i = 0; i < ip.length; i++) {
    const char = ip.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash.toString(16);
}

async function ingestEvent(
  supabase: ReturnType<typeof createClient>,
  event: AnalyticsEvent,
  userId: string | null,
  hotelId: string | null,
  userAgent: string | null,
  ip: string | null
) {
  const { error } = await supabase.from("analytics_events").insert({
    event_name: event.event_name,
    event_version: event.event_version || 1,
    user_id: userId,
    hotel_id: hotelId,
    session_id: event.session_id,
    properties: event.properties || {},
    path: event.path,
    referrer: event.referrer,
    user_agent: userAgent,
    ip_hash: ip ? hashIp(ip) : null,
    client_event_id: event.client_event_id,
    created_at: event.timestamp || new Date().toISOString(),
  });

  return error;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(
      JSON.stringify({ error: "Missing Supabase environment variables" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  // Parse request body
  let body: { events?: AnalyticsEvent[]; event?: AnalyticsEvent };
  try {
    body = await req.json();
  } catch {
    return new Response(
      JSON.stringify({ error: "Invalid JSON body" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Suporta tanto evento único quanto batch
  const events: AnalyticsEvent[] = body.events || (body.event ? [body.event] : []);
  
  if (events.length === 0) {
    return new Response(
      JSON.stringify({ error: "No events provided" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Limita batch size
  if (events.length > 100) {
    return new Response(
      JSON.stringify({ error: "Batch size exceeds maximum of 100 events" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Extrai informações do request
  const userAgent = req.headers.get("user-agent");
  const forwardedFor = req.headers.get("x-forwarded-for");
  const ip = forwardedFor ? forwardedFor.split(",")[0].trim() : null;
  
  // Extrai user_id e hotel_id do token JWT se disponível
  let userId: string | null = null;
  let hotelId: string | null = null;
  
  const authHeader = req.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.substring(7);
    try {
      const { data: { user }, error } = await supabase.auth.getUser(token);
      if (!error && user) {
        userId = user.id;
        
        // Busca o hotel_id do usuário
        const { data: hotel } = await supabase
          .from("hotels")
          .select("id")
          .eq("owner_id", user.id)
          .single();
        
        if (hotel) {
          hotelId = hotel.id;
        }
      }
    } catch {
      // Token inválido, continua sem user_id
    }
  }

  // Valida todos os eventos primeiro
  const validationErrors: { index: number; error: string }[] = [];
  for (let i = 0; i < events.length; i++) {
    const error = validateEvent(events[i]);
    if (error) {
      validationErrors.push({ index: i, error });
    }
  }

  if (validationErrors.length > 0) {
    return new Response(
      JSON.stringify({ error: "Validation failed", details: validationErrors }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // Insere os eventos
  const results = await Promise.allSettled(
    events.map(event => ingestEvent(supabase, event, userId, hotelId, userAgent, ip))
  );

  const successful = results.filter(r => r.status === "fulfilled" && !r.value).length;
  const failed = results.filter(r => r.status === "rejected" || (r.status === "fulfilled" && r.value)).length;

  const errors = results
    .map((r, i) => ({ result: r, index: i }))
    .filter(({ result }) => result.status === "rejected" || (result.status === "fulfilled" && result.value))
    .map(({ result, index }) => ({
      index,
      error: result.status === "rejected" ? result.reason : (result.value as Error).message,
    }));

  return new Response(
    JSON.stringify({
      success: true,
      ingested: successful,
      failed,
      errors: errors.length > 0 ? errors : undefined,
    }),
    { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
});
