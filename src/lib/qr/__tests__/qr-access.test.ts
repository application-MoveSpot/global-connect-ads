import { test } from "node:test";
import assert from "node:assert/strict";
import { qrAccessDenial } from "../qr-access.ts";

const vehicle = { owner_id: "owner-1", driver_id: "driver-1", status: "approved" };

test("un QR chauffeur reste valable tant que le chauffeur est assigné", () => {
  assert.equal(qrAccessDenial({ v: "v", o: "owner-1", d: "driver-1" }, vehicle), null);
});

test("un QR chauffeur est refusé dès que l'assignation est retirée ou changée", () => {
  const claims = { v: "v", o: "owner-1", d: "driver-1" };
  assert.equal(qrAccessDenial(claims, { ...vehicle, driver_id: null }), "driver_unassigned");
  assert.equal(qrAccessDenial(claims, { ...vehicle, driver_id: "driver-2" }), "driver_unassigned");
});

test("un QR véhicule sans chauffeur ne dépend pas de l'assignation", () => {
  assert.equal(
    qrAccessDenial({ v: "v", o: "owner-1", d: null }, { ...vehicle, driver_id: null }),
    null,
  );
});

test("un QR est refusé si le véhicule a disparu, changé de propriétaire ou n'est plus approuvé", () => {
  const claims = { v: "v", o: "owner-1" };
  assert.equal(qrAccessDenial(claims, null), "vehicle_missing");
  assert.equal(qrAccessDenial(claims, { ...vehicle, owner_id: "owner-2" }), "owner_changed");
  assert.equal(qrAccessDenial(claims, { ...vehicle, status: "pending" }), "not_approved");
});
