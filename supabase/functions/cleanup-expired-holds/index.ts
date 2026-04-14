import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const internalSecret = Deno.env.get("INTERNAL_FUNCTION_SECRET") ?? "";

const JSON_HEADER = { "Content-Type": "application/json" };

function unauthorized() {
  return new Response(JSON.stringify({ error: "Unauthorized" }), {
    status: 401,
    headers: JSON_HEADER,
  });
}

function methodNotAllowed() {
  return new Response(JSON.stringify({ error: "Method not allowed" }), {
    status: 405,
    headers: JSON_HEADER,
  });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return methodNotAllowed();
  }

  const authHeader = req.headers.get("authorization");
  if (!internalSecret || authHeader !== `Bearer ${internalSecret}`) {
    return unauthorized();
  }

  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: "Server misconfigured" }), {
      status: 500,
      headers: JSON_HEADER,
    });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  const { error } = await supabase.rpc("cancel_expired_holds");

  if (error) {
    console.error("cancel_expired_holds failed:", error.message);
    return new Response(JSON.stringify({ error: "Internal error" }), {
      status: 500,
      headers: JSON_HEADER,
    });
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: JSON_HEADER,
  });
});
