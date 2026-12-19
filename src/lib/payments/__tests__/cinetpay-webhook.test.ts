import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

type Transaction = { status: string; amount: number; currency: string; customData: string | null };

// Exercise the real POST handler without any live payment or wallet writes.
function webhookHarness(tx: Transaction, duplicate = false, known = true) {
  const credits: Record<string, unknown>[] = [];
  const errors: unknown[] = [];
  let checks = 0;
  const tableQuery = (data: unknown) => {
    const query = { select: () => query, eq: () => query, maybeSingle: async () => ({ data }) };
    return query;
  };
  // The checkout recorded this transaction for test-user and 5000 XOF.
  const tables: Record<string, unknown> = {
    cinetpay_topup_intents: known ? { user_id: "test-user", amount_xof: 5000 } : null,
    wallet_transactions: duplicate ? { id: "existing" } : null,
  };
  const dependencies: Record<string, unknown> = {
    "@tanstack/react-router": { createFileRoute: () => (options: unknown) => options },
    "@/lib/payments/cinetpay.server": {
      verifyCinetPayTransaction: async () => {
        checks++;
        return tx;
      },
    },
    "@/lib/sentry.server": { captureServerException: (error: unknown) => errors.push(error) },
    "@/integrations/supabase/client.server": {
      supabaseAdmin: {
        from: (table: string) => tableQuery(tables[table]),
        rpc: async (_name: string, args: Record<string, unknown>) => {
          credits.push(args);
          return { error: null };
        },
      },
    },
  };
  const source = readFileSync(
    new URL("../../../routes/api/public/cinetpay/webhook.ts", import.meta.url),
    "utf8",
  );
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exported: Record<string, unknown> = {};
  new Function("require", "exports", compiled)((name: string) => {
    if (!(name in dependencies)) throw new Error(`Unexpected dependency: ${name}`);
    return dependencies[name];
  }, exported);
  const route = exported["Route"] as {
    server: { handlers: { POST: (args: { request: Request }) => Promise<Response> } };
  };
  return {
    run: () =>
      route.server.handlers.POST({
        request: new Request("https://move-spot.com/api/public/cinetpay/webhook", {
          method: "POST",
          body: JSON.stringify({ cpm_trans_id: "isolated-transaction", amount_eur_cents: 999999 }),
          headers: { "Content-Type": "application/json" },
        }),
      }),
    credits,
    errors,
    checks: () => checks,
  };
}

const transaction = (amountEurCents: unknown): Transaction => ({
  status: "ACCEPTED",
  amount: 5000,
  currency: "xof",
  customData: JSON.stringify({ user_id: "test-user", amount_eur_cents: amountEurCents }),
});

describe("CinetPay verified wallet credit", () => {
  it("credits 762 EUR cents for a verified 5000 XOF payment, ignoring callback amounts", async () => {
    const harness = webhookHarness(transaction(762));
    assert.equal((await harness.run()).status, 200);
    assert.equal(harness.checks(), 1);
    assert.equal(harness.credits.length, 1);
    assert.equal(harness.credits[0]?.["p_amount_cents"], 762);
  });

  it("allows exactly two cents rounding tolerance in either direction", async () => {
    for (const amount of [760, 764]) {
      const harness = webhookHarness(transaction(amount));
      assert.equal((await harness.run()).status, 200);
      assert.equal(harness.credits[0]?.["p_amount_cents"], amount);
    }
  });

  it("rejects differences above two cents with 422 before wallet credit", async () => {
    for (const amount of [759, 765, 999999]) {
      const harness = webhookHarness(transaction(amount));
      const response = await harness.run();
      assert.equal(response.status, 422);
      assert.equal(await response.text(), "Amount mismatch");
      assert.equal(harness.credits.length, 0);
      assert.equal(harness.errors.length, 1);
    }
  });

  it("validates legacy XOF metadata against the verified charge", async () => {
    for (const amount of [5000, 20000]) {
      const tx = {
        ...transaction(762),
        customData: JSON.stringify({ user_id: "test-user", amount_xof: amount }),
      };
      const harness = webhookHarness(tx);
      assert.equal((await harness.run()).status, amount === 5000 ? 200 : 422);
      assert.equal(harness.credits.length, amount === 5000 ? 1 : 0);
    }
  });

  it("rejects nonnumeric, fractional or negative credit metadata", async () => {
    for (const amount of ["762", 762.5, -762, {}, "NaN"]) {
      const harness = webhookHarness(transaction(amount));
      assert.equal((await harness.run()).status, 422);
      assert.equal(harness.credits.length, 0);
    }
  });

  it("rejects invalid verified amounts or non-XOF currencies", async () => {
    for (const tx of [
      { ...transaction(762), amount: NaN },
      { ...transaction(762), amount: Infinity },
      { ...transaction(762), amount: 0 },
      { ...transaction(762), amount: -5000 },
      { ...transaction(762), currency: "EUR" },
    ]) {
      const harness = webhookHarness(tx);
      assert.equal((await harness.run()).status, 422);
      assert.equal(harness.credits.length, 0);
    }
  });

  it("ignores transactions the checkout never created, without asking the provider", async () => {
    const harness = webhookHarness(transaction(762), false, false);
    assert.equal((await harness.run()).status, 404);
    assert.equal(harness.checks(), 0);
    assert.equal(harness.credits.length, 0);
  });

  it("refuses to credit an account other than the one that started the top-up", async () => {
    const tx = {
      ...transaction(762),
      customData: JSON.stringify({ user_id: "someone-else", amount_eur_cents: 762 }),
    };
    const harness = webhookHarness(tx);
    assert.equal((await harness.run()).status, 422);
    assert.equal(harness.credits.length, 0);
  });

  it("refuses a charged amount different from the one chosen at checkout", async () => {
    const tx = { ...transaction(1524), amount: 10000 };
    const harness = webhookHarness(tx);
    assert.equal((await harness.run()).status, 422);
    assert.equal(harness.credits.length, 0);
  });

  it("keeps unaccepted payments and duplicate callbacks from crediting", async () => {
    const pending = webhookHarness({ ...transaction(762), status: "PENDING" });
    assert.equal((await pending.run()).status, 200);
    assert.equal(pending.credits.length, 0);
    const duplicate = webhookHarness(transaction(762), true);
    assert.equal((await duplicate.run()).status, 200);
    assert.equal(duplicate.checks(), 0);
    assert.equal(duplicate.credits.length, 0);
  });
});
