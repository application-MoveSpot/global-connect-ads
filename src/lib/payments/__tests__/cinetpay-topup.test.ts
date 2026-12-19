import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { z } from "zod";
import { resolveCinetPayTopupAmount } from "../cinetpay-topup-amount.ts";

// Execute the real validator and handler with isolated infrastructure. No live
// credentials, database writes or provider requests are used by this test.
function checkoutHarness() {
  let status = 200;
  let databaseCalls = 0;
  const payments: Record<string, unknown>[] = [];
  const intents: Record<string, unknown>[] = [];
  type Input = { amountXof?: unknown; returnUrl: string };
  type Result = { error: string } | { payment_url: string; transaction_id: string };
  type Context = { userId: string; supabase: unknown };
  let validate: (data: Input) => Input = (data) => data;
  const builder = {
    middleware: () => builder,
    validator: (validator: typeof validate) => {
      validate = validator;
      return builder;
    },
    inputValidator: (validator: typeof validate) => {
      validate = validator;
      return builder;
    },
    handler:
      (handler: (args: { data: Input; context: Context }) => Promise<Result>) =>
      (data: Input, context: Context) =>
        handler({ data: validate(data), context }),
  };
  const dependencies: Record<string, unknown> = {
    "@tanstack/react-start": { createServerFn: () => builder },
    "@tanstack/react-start/server": {
      setResponseStatus: (code: number) => {
        status = code;
      },
    },
    "@/integrations/supabase/auth-middleware": { requireSupabaseAuth: {} },
    "@/lib/security/safe-return-url": { safeReturnUrl: (url: string) => url },
    "@/lib/sentry.server": { captureServerException: () => {} },
    "./cinetpay-topup-amount": { resolveCinetPayTopupAmount },
    "@/integrations/supabase/client.server": {
      supabaseAdmin: {
        from: () => ({
          insert: async (row: Record<string, unknown>) => {
            intents.push(row);
            return { error: null };
          },
        }),
      },
    },
    zod: { z },
  };
  const source = readFileSync(new URL("../cinetpay.server.ts", import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exported: Record<string, unknown> = {};
  new Function("require", "exports", "process", "fetch", compiled)(
    (name: string) => {
      if (!(name in dependencies)) throw new Error(`Unexpected dependency: ${name}`);
      return dependencies[name];
    },
    exported,
    { env: { CINETPAY_API_KEY: "isolated-test", CINETPAY_SITE_ID: "test-site" } },
    async (_url: string, options: { body: string }) => {
      payments.push(JSON.parse(options.body) as Record<string, unknown>);
      return {
        ok: true,
        json: async () => ({
          code: "201",
          data: { payment_url: "https://checkout.example/payment" },
        }),
      };
    },
  );
  const checkout = exported["createCinetPayTopupCheckout"];
  assert.equal(typeof checkout, "function");
  const query = {
    select: () => query,
    eq: () => query,
    gte: async () => ({ data: [] }),
  };
  const context: Context = {
    userId: "00000000-0000-4000-8000-000000000001",
    supabase: {
      from: () => {
        databaseCalls++;
        return query;
      },
      auth: { getUser: async () => ({ data: { user: { email: "test@example.com" } } }) },
    },
  };
  return {
    run: (amountXof: unknown) =>
      (checkout as (data: Input, context: Context) => Promise<Result>)(
        { amountXof, returnUrl: "https://move-spot.com/advertiser/portefeuille" },
        context,
      ),
    status: () => status,
    databaseCalls: () => databaseCalls,
    payments,
    intents,
  };
}

describe("CinetPay top-up server amount policy", () => {
  it("accepts only the six authorized XOF amounts", async () => {
    for (const amount of [500, 1000, 2000, 5000, 10000, 20000]) {
      const harness = checkoutHarness();
      const result = await harness.run(amount);
      assert.ok("payment_url" in result);
      assert.equal(harness.status(), 200);
      assert.equal(harness.payments.length, 1);
      const payment = harness.payments[0];
      assert.ok(payment);
      assert.equal(payment["amount"], amount);
      // The top-up is recorded for this account before the provider is called.
      assert.equal(harness.intents.length, 1);
      assert.equal(harness.intents[0]?.["transaction_id"], payment["transaction_id"]);
      assert.equal(harness.intents[0]?.["user_id"], "00000000-0000-4000-8000-000000000001");
      assert.equal(harness.intents[0]?.["amount_xof"], amount);
      const metadata = JSON.parse(String(payment["metadata"])) as Record<string, unknown>;
      assert.equal(metadata["amount_xof"], amount);
      assert.equal(metadata["amount_eur_cents"], Math.round((amount / 655.957) * 100));
    }
  });

  it("rejects unauthorized and malformed amounts with HTTP 400 before database or payment calls", async () => {
    for (const amount of [
      1,
      100,
      499,
      501,
      32800,
      5000000,
      0,
      -500,
      500.1,
      "500",
      null,
      undefined,
      NaN,
      Infinity,
      {},
    ]) {
      const harness = checkoutHarness();
      const result = await harness.run(amount);
      assert.ok("error" in result);
      assert.equal(harness.status(), 400, `invalid amount: ${String(amount)}`);
      assert.equal(harness.databaseCalls(), 0);
      assert.equal(harness.intents.length, 0);
      assert.equal(harness.payments.length, 0);
    }
  });
});
