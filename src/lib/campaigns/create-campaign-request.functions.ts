import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

const CreateCampaignRequestInput = z.object({
  vehicle_id: z.string().uuid(),
  spot_name: z.string().max(200),
  spot_location: z.string().max(500),
  company: z.string().max(200),
  email: z.string().email().max(254),
  message: z.string().max(5000).optional().default(""),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  daily_start_time: z.string().max(5).optional(),
  daily_end_time: z.string().max(5).optional(),
  country_code: z.string().max(5).optional(),
  timezone: z.string().max(50).optional(),
  route_zones: z.array(z.string()).max(50).optional().default([]),
  route_waypoints: z.array(z.unknown()).max(50).optional().default([]),
  route_pois: z.array(z.unknown()).max(50).optional().default([]),
  estimated_impressions_per_day: z.number().int().nonnegative().nullable().optional(),
  creative_files: z.array(z.string().max(500)).max(10).optional().default([]),
  // pose_fee_cents and depose_fee_cents are intentionally NOT accepted from client
  // They are always fetched server-side from installer_fee_config to prevent manipulation
  installation_notes: z.string().max(500).nullable().optional(),
  pose_location_type: z.enum(["garage", "domicile"]).nullable().optional(),
  installation_address: z.string().max(500).nullable().optional(),
  ad_format: z.string().max(100).nullable().optional(),
});

export const createCampaignRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => CreateCampaignRequestInput.parse(d))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Verify this user has an advertiser profile — use supabaseAdmin to bypass RLS
    // and guarantee the check cannot be circumvented by a crafted Supabase session.
    const { data: profile, error: profileErr } = await supabaseAdmin
      .from("advertiser_profiles")
      .select("user_id, full_name, company")
      .eq("user_id", context.userId)
      .maybeSingle();

    if (profileErr || !profile) {
      throw new Error("Profil annonceur introuvable");
    }

    // Look up vehicle price server-side — ignore any client-supplied price
    const { data: vehicle, error: vehicleErr } = await supabaseAdmin
      .from("vehicles")
      .select("id, price_per_day, status")
      .eq("id", data.vehicle_id)
      .maybeSingle();

    if (vehicleErr || !vehicle) {
      throw new Error("Véhicule introuvable");
    }
    if (vehicle.status !== "approved") {
      throw new Error("Ce véhicule n'est pas disponible à la réservation");
    }

    // Compute days_count server-side; spot_price and total_price are intentionally
    // omitted from the INSERT payload — the trg_aa_enforce_campaign_total_price
    // BEFORE INSERT trigger overwrites them from vehicles.price_per_day, so the
    // authenticated client can never influence the charged amount.
    // Fetch installer fees server-side — never trust client-supplied values
    const { getInstallerFees } = await import("@/lib/campaigns/installer-fees.server");
    const { poseFee, deposeFee } = await getInstallerFees();

    const startMs = new Date(data.start_date + "T00:00:00Z").getTime();
    const endMs = new Date(data.end_date + "T00:00:00Z").getTime();
    if (isNaN(startMs) || isNaN(endMs) || endMs < startMs) {
      throw new Error("Dates invalides");
    }
    const daysCount = Math.round((endMs - startMs) / 86400000) + 1;

    const record: Database["public"]["Tables"]["campaign_requests"]["Insert"] = {
      user_id: context.userId,
      spot_id: data.vehicle_id,
      vehicle_id: data.vehicle_id,
      spot_name: data.spot_name,
      spot_location: data.spot_location,
      company: data.company,
      email: data.email,
      message: data.message,
      start_date: data.start_date,
      end_date: data.end_date,
      days_count: daysCount,
      daily_start_time: data.daily_start_time ?? "08:00",
      daily_end_time: data.daily_end_time ?? "20:00",
      country_code: data.country_code as never,
      timezone: data.timezone as never,
      route_zones: data.route_zones,
      route_waypoints: data.route_waypoints,
      route_pois: data.route_pois,
      estimated_impressions_per_day: data.estimated_impressions_per_day ?? null,
      creative_files: data.creative_files,
      pose_fee_cents: poseFee,
      depose_fee_cents: deposeFee,
      installation_notes: data.installation_notes ?? null,
      pose_location_type: data.pose_location_type ?? null,
      installation_address: data.installation_address ?? null,
      ad_format: data.ad_format ?? null,
    };

    const { data: created, error } = await supabase
      .from("campaign_requests")
      .insert(record)
      .select("id, status, admin_notes, total_price, spot_price")
      .single();

    if (error) {
      throw new Error(error.message);
    }

    if (!created.total_price || created.total_price <= 0) {
      throw new Error("Erreur de calcul du prix : le trigger n'a pas pu résoudre le tarif.");
    }

    return { id: created.id, status: created.status, admin_notes: created.admin_notes };
  });
