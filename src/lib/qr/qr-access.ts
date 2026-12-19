// Pure rule deciding whether a signed QR token still grants access to its vehicle.
// A signature only proves the token was issued once; the current vehicle row
// decides whether it is still usable (assignment removed, vehicle transferred…).

export type QrTokenClaims = {
  v: string; // vehicle id
  o: string; // owner profile id
  d?: string | null; // driver id (driver tokens)
};

export type QrVehicleState = {
  owner_id: string | null;
  driver_id: string | null;
  status: string | null;
};

export type QrAccessDenial =
  "vehicle_missing" | "owner_changed" | "not_approved" | "driver_unassigned";

export function qrAccessDenial(
  claims: QrTokenClaims,
  vehicle: QrVehicleState | null | undefined,
): QrAccessDenial | null {
  if (!vehicle) return "vehicle_missing";
  if (vehicle.owner_id !== claims.o) return "owner_changed";
  if (vehicle.status !== "approved") return "not_approved";
  // Driver tokens stop working as soon as the owner removes or changes the assignment.
  if (claims.d && vehicle.driver_id !== claims.d) return "driver_unassigned";
  return null;
}
