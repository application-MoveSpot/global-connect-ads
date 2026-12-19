const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const INTERNAL_SECRET = Deno.env.get("INTERNAL_FUNCTION_SECRET") ?? "";

// Modèle gte-small intégré à Supabase — gratuit, 384 dimensions, aucune clé externe requise.
// @ts-ignore — Supabase.ai est injecté dans le runtime Edge Functions.
declare const Supabase: {
  ai: {
    Session: new (model: string) => {
      run: (input: string, opts?: object) => Promise<Float32Array>;
    };
  };
};

const session = new Supabase.ai.Session("gte-small");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Auth guard — internal calls only
  const incomingToken =
    req.headers.get("x-internal-secret") ??
    req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    "";
  const validTokens = [SERVICE_ROLE_KEY, INTERNAL_SECRET].filter(Boolean);
  if (!validTokens.includes(incomingToken)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const { text } = await req.json();
    if (!text || typeof text !== "string" || text.trim().length === 0) {
      return new Response(JSON.stringify({ error: "text is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const embedding = await session.run(text.trim().slice(0, 512), {
      mean_pool: true,
      normalize: true,
    });

    return new Response(JSON.stringify({ embedding: Array.from(embedding) }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("embed-query error:", err);
    return new Response(JSON.stringify({ error: "internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
