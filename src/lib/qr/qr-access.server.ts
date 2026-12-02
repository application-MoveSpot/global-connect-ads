// Server-only: checks a verified QR token against the live vehicle row.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { qrAccessDenial, type QrTokenClaims } from "./qr-access";

/** Throws when the token no longer grants access to its vehicle. */
export async function assertQrTokenActive(claims: QrTokenClaims): Promise<void> {
  const { data: vehicle, error } = await supabaseAdmin
    .from("vehicles")
    .select("owner_id, driver_id, status")
    .eq("id", claims.v)
    .maybeSingle();
  if (error) throw new Error("Erreur serveur.");
  if (qrAccessDenial(claims, vehicle)) {
    throw new Error("QR révoqué ou véhicule indisponible.");
  }
}
