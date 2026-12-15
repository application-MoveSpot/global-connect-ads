import { test } from "node:test";
import assert from "node:assert/strict";
import { requireAdminMFA } from "../../../integrations/supabase/admin-auth-middleware.ts";

type Invocation = {
  context: { claims: { aal: string }; supabase: { rpc: () => Promise<{ data: boolean | null }> } };
  next: () => Promise<string>;
};
const runGuard = requireAdminMFA.options.server as unknown as (input: Invocation) => Promise<unknown>;

test("un administrateur sans MFA ne peut pas modifier l'accès bêta", async () => {
  let roleRead = false;
  await assert.rejects(() => runGuard({
    context: { claims: { aal: "aal1" }, supabase: { rpc: async () => { roleRead = true; return { data: true }; } } },
    next: async () => { throw new Error("Action must not run"); },
  }), (error: unknown) => error instanceof Response && error.status === 403);
  assert.equal(roleRead, false);
});

test("la MFA seule sans rôle administrateur ne donne aucun accès", async () => {
  for (const data of [false, null]) {
    await assert.rejects(() => runGuard({
      context: { claims: { aal: "aal2" }, supabase: { rpc: async () => ({ data }) } },
      next: async () => { throw new Error("Action must not run"); },
    }), (error: unknown) => error instanceof Response && error.status === 403);
  }
});

test("le rôle administrateur et la MFA permettent l'action", async () => {
  assert.equal(await runGuard({
    context: { claims: { aal: "aal2" }, supabase: { rpc: async () => ({ data: true }) } },
    next: async () => "authorized",
  }), "authorized");
});