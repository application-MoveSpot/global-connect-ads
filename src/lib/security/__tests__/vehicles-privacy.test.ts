import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const SENSITIVE = [
  "admin_notes",
  "ai_verification",
  "auto_insurance_doc_url",
  "auto_insurance_expires_at",
  "auto_insurance_verified_at",
  "auto_insurance_verified_by",
  "license_plate",
];

test("migration vehicles : table révoquée puis GRANT sans colonne sensible", () => {
  const sql = readFileSync(
    "supabase/migrations/20261220000000_vehicles_private_columns_authenticated.sql",
    "utf8",
  );
  const code = sql
    .split("\n")
    .filter((l) => !l.trim().startsWith("--"))
    .join("\n");
  const revoke = code.indexOf("REVOKE SELECT ON public.vehicles FROM authenticated");
  const grant = code.search(/GRANT SELECT \(/);
  assert.ok(revoke >= 0 && grant > revoke, "REVOKE table puis GRANT colonnes");
  const cols = code.slice(grant, code.indexOf(")", grant));
  for (const c of SENSITIVE) assert.ok(!cols.includes(c), `${c} ne doit pas être accordé`);
});

test("le code ne lit jamais vehicles en select(*)", () => {
  const bad: string[] = [];
  const walk = (d: string) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) {
        if (f !== "node_modules" && f !== "__tests__") walk(p);
      } else if (/\.(ts|tsx)$/.test(f) && !p.endsWith("types.ts")) {
        const s = readFileSync(p, "utf8");
        if (/vehicles\(\*\)/.test(s)) bad.push(p);
        if (/\.from\("vehicles"\)\s*\.select\(\s*["'`]\*["'`]/.test(s)) bad.push(p);
      }
    }
  };
  walk("src");
  assert.deepEqual(bad, []);
});
