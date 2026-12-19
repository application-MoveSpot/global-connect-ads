/**
 * ingest-gps-coordinates — Edge Function
 *
 * Reçoit un point GPS d'un chauffeur et l'insère dans vehicle_positions.
 * Met à jour la dernière position connue sur le véhicule.
 *
 * Request body:
 *   vehicle_id           string (UUID)
 *   campaign_request_id  string (UUID)
 *   lat                  number
 *   lng                  number
 *   speed?               number  (m/s)
 *   heading?             number  (degrés, 0–360)
 *   accuracy?            number  (mètres)
 *   recorded_at?         string  (ISO 8601, défaut : now())
 */

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // ── Auth ──────────────────────────────────────────────────────────────────
  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return json({ error: "Missing authorization" }, 401);
  }

  const userClient = createClient(SUPABASE_URL, ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const {
    data: { user },
    error: authErr,
  } = await userClient.auth.getUser();
  if (authErr || !user) return json({ error: "Unauthorized" }, 401);

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

  // ── Parse body ────────────────────────────────────────────────────────────
  let body: {
    vehicle_id: string;
    campaign_request_id: string;
    lat: number;
    lng: number;
    speed?: number | null;
    heading?: number | null;
    accuracy?: number | null;
    recorded_at?: string | null;
  };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const { vehicle_id, campaign_request_id, lat, lng, speed, heading, accuracy, recorded_at } = body;

  // ── Validate inputs ───────────────────────────────────────────────────────
  if (!vehicle_id || typeof vehicle_id !== "string") {
    return json({ error: "vehicle_id is required" }, 422);
  }
  if (!campaign_request_id || typeof campaign_request_id !== "string") {
    return json({ error: "campaign_request_id is required" }, 422);
  }
  if (typeof lat !== "number" || typeof lng !== "number") {
    return json({ error: "lat and lng must be numbers" }, 422);
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return json({ error: "Invalid GPS coordinates" }, 422);
  }

  // ── Vérifier que le véhicule existe ─────────────────────────────────────────
  // Ownership is checked BEFORE revealing any campaign status to prevent
  // authenticated users from probing campaign state via vehicle_id/campaign_request_id.
  const { data: vehicle, error: vehicleErr } = await admin
    .from("vehicles")
    .select("id, owner_id, driver_id")
    .eq("id", vehicle_id)
    .maybeSingle();

  if (vehicleErr || !vehicle) {
    return json({ error: "Vehicle not found" }, 404);
  }

  // ── H1: Rejeter si l'utilisateur n'est ni propriétaire ni chauffeur assigné ─
  // vehicles.owner_id → owner_profiles(id), owner_profiles.user_id → auth.users
  // vehicles.driver_id → drivers(id),       drivers.user_id        → auth.users
  const [ownerCheck, driverCheck] = await Promise.all([
    admin
      .from("owner_profiles")
      .select("id")
      .eq("id", vehicle.owner_id)
      .eq("user_id", user.id)
      .maybeSingle(),
    vehicle.driver_id
      ? admin
          .from("drivers")
          .select("id")
          .eq("id", vehicle.driver_id)
          .eq("user_id", user.id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (!ownerCheck.data && !driverCheck.data) {
    return json(
      { error: "Forbidden: vous n'êtes ni propriétaire ni chauffeur assigné de ce véhicule" },
      403,
    );
  }

  // ── Vérifier que la campagne est active ───────────────────────────────────
  // Ownership is already verified above; pm_status is intentionally omitted from
  // the error response to avoid leaking internal campaign state.
  const { data: campaign, error: campaignErr } = await admin
    .from("campaign_requests")
    .select("id, pm_status, advertiser_id, owner_id, vehicle_id")
    .eq("id", campaign_request_id)
    .maybeSingle();

  if (campaignErr || !campaign) {
    return json({ error: "Campaign not found" }, 404);
  }

  if (campaign.pm_status !== "active") {
    return json(
      { error: "Campaign is not active. GPS ingestion is only allowed for active campaigns." },
      409,
    );
  }

  // ── La campagne doit porter sur ce véhicule ───────────────────────────────
  if (campaign.vehicle_id !== vehicle_id) {
    return json({ error: "Forbidden: this campaign is not linked to this vehicle" }, 403);
  }

  const now = Date.now();
  const MAX_AGE_MS = 5 * 60 * 1000; // 5 minutes in the past
  const MAX_AHEAD_MS = 30 * 1000; // 30 seconds in the future

  let posTs: number;
  if (recorded_at) {
    posTs = new Date(recorded_at).getTime();
    if (isNaN(posTs)) return json({ error: "recorded_at invalide" }, 422);
    const drift = now - posTs;
    if (drift > MAX_AGE_MS || drift < -MAX_AHEAD_MS) {
      return json({ error: "recorded_at hors fenêtre temporelle autorisée (±5 min)" }, 422);
    }
  } else {
    posTs = now;
  }
  const posRecordedAt = new Date(posTs).toISOString();

  // ── Insérer le point GPS ──────────────────────────────────────────────────
  const { error: insertErr } = await admin.from("vehicle_positions").insert({
    vehicle_id,
    campaign_request_id,
    owner_id: vehicle.owner_id,
    lat,
    lng,
    speed: speed ?? null,
    heading: heading ?? null,
    accuracy: accuracy ?? null,
    recorded_at: posRecordedAt,
  });

  if (insertErr) {
    console.error("Failed to insert GPS point:", insertErr);
    return json({ error: "Failed to store GPS point" }, 500);
  }

  // ── Mettre à jour la dernière position connue sur le véhicule ─────────────
  const { error: updateErr } = await admin
    .from("vehicles")
    .update({
      last_position_at: posRecordedAt,
      last_lat: lat,
      last_lng: lng,
    })
    .eq("id", vehicle_id);

  if (updateErr) {
    // Non-bloquant : le point est déjà inséré
    console.error("Failed to update vehicle last position:", updateErr);
  }

  return json({
    ok: true,
    vehicle_id,
    campaign_request_id,
    recorded_at: posRecordedAt,
  });
});

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
