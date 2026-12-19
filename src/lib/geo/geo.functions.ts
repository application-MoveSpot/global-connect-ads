import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getOwnerProfileId } from "@/lib/fleet/owner-profile";

/**
 * Vérifie côté base (PostGIS) si une position GPS est à l'intérieur
 * du polygone de ciblage d'une campagne.
 * Retourne null si la campagne n'a pas de zone définie.
 */
export const checkPointInCampaignZone = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) =>
    z
      .object({
        campaignRequestId: z.string().uuid(),
        lat: z.number().min(-90).max(90),
        lng: z.number().min(-180).max(180),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // La zone d'une campagne n'est consultable que par son annonceur, par le propriétaire
    // ou le chauffeur du véhicule concerné, ou par un administrateur.
    const { data: campaign } = await supabaseAdmin
      .from("campaign_requests")
      .select("user_id, vehicle_id")
      .eq("id", data.campaignRequestId)
      .maybeSingle();
    if (!campaign) throw new Error("Campagne introuvable.");
    let allowed = campaign.user_id === userId;
    if (!allowed && campaign.vehicle_id) {
      const ownerProfileId = await getOwnerProfileId(supabase, userId);
      const { data: ownDrivers } = await supabase
        .from("drivers")
        .select("id")
        .eq("user_id", userId);
      const { data: vehicle } = await supabaseAdmin
        .from("vehicles")
        .select("owner_id, driver_id")
        .eq("id", campaign.vehicle_id)
        .maybeSingle();
      const driverIds = (ownDrivers ?? []).map((d: { id: string }) => d.id);
      allowed =
        !!vehicle &&
        ((!!ownerProfileId && vehicle.owner_id === ownerProfileId) ||
          (!!vehicle.driver_id && driverIds.includes(vehicle.driver_id)));
    }
    if (!allowed) {
      const { data: isAdmin } = await supabase.rpc("has_role", {
        _user_id: userId,
        _role: "admin",
      });
      allowed = !!isAdmin;
    }
    if (!allowed) throw new Error("Accès non autorisé à cette campagne.");

    const { data: inside, error } = await supabaseAdmin.rpc("is_point_in_campaign_zone", {
      p_campaign_id: data.campaignRequestId,
      p_lat: data.lat,
      p_lng: data.lng,
    });
    if (error) throw new Error(error.message);
    return { inside: inside as boolean | null };
  });
