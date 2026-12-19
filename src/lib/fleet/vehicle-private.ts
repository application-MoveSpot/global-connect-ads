import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Colonnes de `public.vehicles` lisibles par tout utilisateur connecté.
 * Les colonnes privées (plaque, notes admin, assurance, vérification IA) ne sont
 * accessibles que via la fonction `get_vehicles_private` (propriétaire ou admin).
 */
export const VEHICLE_PUBLIC_COLUMNS =
  "id, owner_id, driver_id, type, condition, name, description, format_publicitaire, surface_m2, km_per_day, zones, covering_zone, price_per_day, photos, status, brand, model, color, created_at, updated_at, auto_insurance_verified";

export type VehiclePrivate = {
  id: string;
  license_plate: string | null;
  admin_notes: string | null;
  ai_verification: Record<string, unknown> | null;
  auto_insurance_doc_url: string | null;
  auto_insurance_expires_at: string | null;
  auto_insurance_verified_at: string | null;
  auto_insurance_verified_by: string | null;
};

/** Champs privés par id de véhicule (propriétaire : les siens ; admin : tous). */
export async function fetchVehiclesPrivate(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: SupabaseClient<any>,
  ids?: string[],
): Promise<Map<string, VehiclePrivate>> {
  const out = new Map<string, VehiclePrivate>();
  if (ids && ids.length === 0) return out;
  const { data, error } = await (
    supabase.rpc as unknown as (
      fn: string,
      args: Record<string, unknown>,
    ) => PromiseLike<{ data: VehiclePrivate[] | null; error: { message: string } | null }>
  )("get_vehicles_private", { p_vehicle_ids: ids ?? null });
  if (error) throw new Error(error.message);
  for (const row of data ?? []) out.set(row.id, row);
  return out;
}
