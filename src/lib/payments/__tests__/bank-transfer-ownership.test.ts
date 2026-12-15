import { test } from "node:test";
import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import { assertBankTransferCampaignOwner } from "../bank-transfer-ownership.server.ts";

function clientFor(ownerId: string | null, lookupError = false) {
  const filters: Record<string, string> = {};
  const query = {
    select() { return query; },
    eq(column: string, value: string) { filters[column] = value; return query; },
    async maybeSingle() {
      return {
        data: ownerId && filters["id"] === "campaign-1" && filters["user_id"] === ownerId
          ? { id: "campaign-1" } : null,
        error: lookupError ? { message: "unavailable" } : null,
      };
    },
  };
  return { from: () => query } as unknown as SupabaseClient;
}

test("le déposant peut régler uniquement sa propre campagne", async () => {
  await assert.doesNotReject(() =>
    assertBankTransferCampaignOwner(clientFor("advertiser-1"), "campaign-1", "advertiser-1"));
});

test("une campagne liée à un autre annonceur est refusée", async () => {
  await assert.rejects(() =>
    assertBankTransferCampaignOwner(clientFor("victim"), "campaign-1", "depositor"),
    /accès non autorisé/);
});

test("une campagne supprimée ou une lecture en erreur ne déclenche aucun paiement", async () => {
  for (const client of [clientFor(null), clientFor("advertiser-1", true)]) {
    await assert.rejects(() =>
      assertBankTransferCampaignOwner(client, "campaign-1", "advertiser-1"),
      /accès non autorisé/);
  }
});