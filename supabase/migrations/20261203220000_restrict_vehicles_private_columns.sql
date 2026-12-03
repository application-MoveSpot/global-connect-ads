-- Migration: restrict_vehicles_private_columns
-- Fixes: "Anyone can read owners' private vehicle details"
--
-- Attack vector:
--   The "Anyone can view approved vehicles" RLS policy allows anon and authenticated
--   roles to SELECT all columns on the vehicles table, including:
--     - admin_notes        (internal moderation notes written by admins)
--     - auto_insurance_doc_url / auto_insurance_expires_at / auto_insurance_verified_*
--       (private insurance documents of other owners)
--     - license_plate      (personal data, can expose vehicle owner identity)
--
-- Fix: revoke column-level SELECT on private fields from anon and authenticated.
--   Admin functions use supabaseAdmin (service_role) which bypasses column grants,
--   so admin access to these columns is unaffected.
--   Vehicle owners accessing their own rows lose visibility of admin_notes (by design —
--   these are internal notes not meant for owners) but retain all other columns they need.

REVOKE SELECT (
  admin_notes,
  auto_insurance_doc_url,
  auto_insurance_expires_at,
  auto_insurance_verified_at,
  auto_insurance_verified_by
) ON public.vehicles FROM anon, authenticated;
