import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const edgeSecret = Deno.env.get("EDGE_INTERNAL_FUNCTION_SECRET") ?? "";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-edge-internal-secret",
};

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

interface SupportTicketRequest {
  name: string;
  email: string;
  description: string;
  userId?: string | null;
  url?: string;
  userAgent?: string;
}

async function sendSupportEmail(ticket: {
  id: string;
  name: string;
  email: string;
  description: string;
  url?: string;
}) {
  const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
  const SUPPORT_EMAIL =
    Deno.env.get("SUPPORT_EMAIL") || "suporte@pawsada.com.br";

  if (!RESEND_API_KEY) {
    console.log("RESEND_API_KEY não configurado. Email não enviado.");
    return { success: false, error: "Email service not configured" };
  }

  const safeName = escapeHtml(ticket.name);
  const safeEmail = escapeHtml(ticket.email);
  const safeUrl = ticket.url ? escapeHtml(ticket.url) : "N/A";
  const safeDesc = escapeHtml(ticket.description).replace(/\n/g, "<br/>");

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Pawsada Suporte <suporte@pawsada.com.br>",
        to: SUPPORT_EMAIL,
        subject: `Novo Ticket de Suporte #${ticket.id.slice(0, 8)}`,
        html: `
          <h2>Novo Ticket de Suporte</h2>
          <p><strong>ID:</strong> ${escapeHtml(ticket.id.slice(0, 8))}</p>
          <p><strong>Nome:</strong> ${safeName}</p>
          <p><strong>Email:</strong> ${safeEmail}</p>
          <p><strong>URL:</strong> ${safeUrl}</p>
          <hr/>
          <p><strong>Descrição:</strong></p>
          <p>${safeDesc}</p>
        `,
      }),
    });

    if (response.ok) {
      return { success: true };
    } else {
      const error = await response.text();
      console.error("Erro ao enviar email:", error);
      return { success: false, error };
    }
  } catch (error) {
    console.error("Erro ao enviar email:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

async function sendConfirmationEmail(ticket: {
  id: string;
  name: string;
  email: string;
}) {
  const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

  if (!RESEND_API_KEY) {
    console.log(
      "RESEND_API_KEY não configurado. Email de confirmação não enviado.",
    );
    return { success: false };
  }

  const safeName = escapeHtml(ticket.name);

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Pawsada Suporte <suporte@pawsada.com.br>",
        to: ticket.email,
        subject: `Recebemos seu ticket #${ticket.id.slice(0, 8)} - Pawsada`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #333;">Olá, ${safeName}!</h2>
            <p>Recebemos seu ticket de suporte e nossa equipe já está analisando.</p>
            <p><strong>Número do ticket:</strong> #${escapeHtml(ticket.id.slice(0, 8))}</p>
            <p><strong>Prazo de resposta:</strong> 24 horas úteis</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;"/>
            <p style="color: #666; font-size: 14px;">
              Enquanto isso, você pode consultar nossa
              <a href="https://pawsada.com.br/status">página de status</a>
              ou enviar um novo ticket se necessário.
            </p>
          </div>
        `,
      }),
    });

    return { success: response.ok };
  } catch (error) {
    console.error("Erro ao enviar email de confirmação:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  if (
    !edgeSecret ||
    req.headers.get("x-edge-internal-secret") !== edgeSecret
  ) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(
      JSON.stringify({ error: "Server configuration error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  try {
    const body: SupportTicketRequest = await req.json();

    if (!body.name || !body.email || !body.description) {
      return new Response(
        JSON.stringify({ error: "Nome, email e descrição são obrigatórios" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const { data: ticket, error: insertError } = await supabase
      .from("support_tickets")
      .insert({
        user_id: body.userId || null,
        name: body.name,
        email: body.email,
        description: body.description,
        url: body.url,
        user_agent: body.userAgent,
        status: "open",
        priority: "medium",
      })
      .select()
      .single();

    if (insertError) {
      console.error("Erro ao criar ticket:", insertError);
      return new Response(
        JSON.stringify({ error: "Erro ao criar ticket" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const [supportResult, confirmationResult] = await Promise.all([
      sendSupportEmail({
        id: ticket.id,
        name: ticket.name,
        email: ticket.email,
        description: ticket.description,
        url: ticket.url,
      }),
      sendConfirmationEmail({
        id: ticket.id,
        name: ticket.name,
        email: ticket.email,
      }),
    ]);

    return new Response(
      JSON.stringify({
        success: true,
        ticket: {
          id: ticket.id,
          status: ticket.status,
        },
        emails: {
          support: supportResult.success,
          confirmation: confirmationResult.success,
        },
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (error) {
    console.error("Erro no processamento:", error);
    return new Response(
      JSON.stringify({ error: "Erro interno do servidor" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
