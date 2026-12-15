import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chownSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Isolated PostgreSQL: this suite never connects to Lovable Cloud.
const dir = mkdtempSync(join(tmpdir(), "movespot-beta-rls-"));
const root = process.getuid?.() === 0;
if (root) chownSync(dir, 65534, 65534);
const port = "15440";
let started = false;
function command(binary: string, args: string[], input?: string) {
  const executable = process.env["PG_TEST_BIN"] ? join(process.env["PG_TEST_BIN"], binary) : binary;
  const result = spawnSync(root ? "runuser" : executable,
    root ? ["-u", "nobody", "--", executable, ...args] : args,
    { encoding: "utf8", ...(input === undefined ? {} : { input }) });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result.stdout;
}
function sql(input: string) {
  return command("psql", ["-X", "-v", "ON_ERROR_STOP=1", "-h", dir,
    "-p", port, "-U", "postgres", "-d", "postgres", "-At"], input).trim();
}
function session(admin: boolean, aal: string) {
  return `SET LOCAL ROLE authenticated; SET LOCAL movespot.admin='${admin}'; SET LOCAL movespot.aal='${aal}';`;
}
before(() => {
  command("initdb", ["-D", join(dir, "data"), "-U", "postgres", "-A", "trust", "--no-locale"]);
  command("pg_ctl", ["-D", join(dir, "data"), "-l", join(dir, "server.log"),
    "-o", `-k ${dir} -p ${port} -c listen_addresses=''`, "-w", "start"]);
  started = true;
  sql(`CREATE ROLE authenticated; CREATE SCHEMA auth;
    CREATE TYPE public.app_role AS ENUM ('admin');
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '00000000-0000-0000-0000-000000000001'::uuid $$;
    CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql AS $$ SELECT jsonb_build_object('aal',current_setting('movespot.aal',true),'email','self@example.test') $$;
    CREATE FUNCTION public.has_role(uuid,public.app_role) RETURNS boolean LANGUAGE sql AS $$ SELECT coalesce(current_setting('movespot.admin',true),'false')='true' $$;
    GRANT USAGE ON SCHEMA auth TO authenticated;
    CREATE TABLE public.beta_whitelist(email text, note text);
    ALTER TABLE public.beta_whitelist ENABLE ROW LEVEL SECURITY;
    GRANT SELECT,INSERT,UPDATE,DELETE ON public.beta_whitelist TO authenticated;
    CREATE POLICY "Admin can manage beta whitelist" ON public.beta_whitelist USING (true) WITH CHECK (true);
    CREATE POLICY "Users can read own beta whitelist entry" ON public.beta_whitelist FOR SELECT TO authenticated USING (email=auth.jwt()->>'email');
    INSERT INTO public.beta_whitelist VALUES ('self@example.test','existing');`);
  sql(readFileSync(new URL("../../../../drizzle/migrations/0042_enforce_beta_whitelist_admin_mfa.sql", import.meta.url), "utf8"));
});
after(() => {
  if (started) command("pg_ctl", ["-D", join(dir, "data"), "-m", "immediate", "-w", "stop"]);
  rmSync(dir, { recursive: true, force: true });
});
test("l'ancienne policy permissive ne permet plus l'ajout sans MFA", () => {
  sql(`BEGIN; ${session(true, "aal1")} DO $$ BEGIN
    BEGIN INSERT INTO public.beta_whitelist VALUES ('new@example.test',null);
    EXCEPTION WHEN insufficient_privilege THEN RETURN; END;
    RAISE EXCEPTION 'Expected denied insert'; END $$; ROLLBACK;`);
});
test("un utilisateur avec MFA mais sans rôle admin ne peut pas ajouter d'accès", () => {
  sql(`BEGIN; ${session(false, "aal2")} DO $$ BEGIN
    BEGIN INSERT INTO public.beta_whitelist VALUES ('new@example.test',null);
    EXCEPTION WHEN insufficient_privilege THEN RETURN; END;
    RAISE EXCEPTION 'Expected denied insert'; END $$; ROLLBACK;`);
});
test("seul l'administrateur avec MFA peut ajouter et supprimer un accès", () => {
  assert.match(sql(`BEGIN; ${session(true, "aal2")}
    INSERT INTO public.beta_whitelist VALUES ('new@example.test',null);
    DELETE FROM public.beta_whitelist WHERE email='new@example.test' RETURNING email; ROLLBACK;`), /new@example.test/);
});
test("la lecture de sa propre entrée est conservée sans MFA et sa suppression est refusée", () => {
  assert.match(sql(`BEGIN; ${session(false, "aal1")}
    DELETE FROM public.beta_whitelist WHERE email='self@example.test';
    SELECT note FROM public.beta_whitelist WHERE email='self@example.test'; ROLLBACK;`), /existing/);
});