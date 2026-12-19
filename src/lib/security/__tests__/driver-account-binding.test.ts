import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chownSync, existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Real PostgreSQL, isolated temporary cluster: never uses the production connection.
const dir = mkdtempSync(join(tmpdir(), "movespot-driver-binding-"));
const root = process.getuid?.() === 0;
if (root) chownSync(dir, 65534, 65534);
const port = "15439";
let started = false;

// Locate the PostgreSQL bin directory; needed when running as nobody via runuser.
function findPgBin(): string {
  for (const v of ["17", "16", "15", "14"]) {
    const p = `/usr/lib/postgresql/${v}/bin`;
    if (existsSync(p)) return p;
  }
  return "/usr/bin";
}
const pgBinEnv = { ...process.env, PATH: `${findPgBin()}:${process.env.PATH ?? ""}` };

function command(binary: string, args: string[], input?: string) {
  const result = spawnSync(
    root ? "runuser" : binary,
    root ? ["-u", "nobody", "--", binary, ...args] : args,
    { encoding: "utf8", env: pgBinEnv, ...(input === undefined ? {} : { input }) },
  );
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return result.stdout;
}
function sql(input: string) {
  return command(
    "psql",
    [
      "-X",
      "-v",
      "ON_ERROR_STOP=1",
      "-h",
      dir,
      "-p",
      port,
      "-U",
      "postgres",
      "-d",
      "postgres",
      "-At",
    ],
    input,
  ).trim();
}
const actor = "SET LOCAL ROLE authenticated;";
const self = "00000000-0000-0000-0000-000000000001";
const other = "00000000-0000-0000-0000-000000000002";
function denied(statement: string) {
  sql(`BEGIN; ${actor} DO $$ BEGIN
    BEGIN ${statement}; EXCEPTION WHEN insufficient_privilege THEN RETURN; END;
    RAISE EXCEPTION 'Expected forbidden driver account binding';
  END $$; ROLLBACK;`);
}

before(() => {
  command("initdb", ["-D", join(dir, "data"), "-U", "postgres", "-A", "trust", "--no-locale"]);
  command("pg_ctl", [
    "-D",
    join(dir, "data"),
    "-l",
    join(dir, "server.log"),
    "-o",
    `-k ${dir} -p ${port} -c listen_addresses=''`,
    "-w",
    "start",
  ]);
  started = true;
  sql(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT '${self}'::uuid $$;
    CREATE FUNCTION public.has_role(uuid,text) RETURNS boolean LANGUAGE sql AS $$ SELECT false $$;
    CREATE TABLE public.drivers(id integer PRIMARY KEY, user_id uuid, full_name text);
    GRANT SELECT,INSERT,UPDATE,DELETE ON public.drivers TO authenticated;
    GRANT ALL ON public.drivers TO service_role;
    GRANT USAGE ON SCHEMA auth TO authenticated,service_role;
    INSERT INTO public.drivers VALUES (1,NULL,'Unbound'), (2,'${other}','Bound');`);
  sql(
    readFileSync(
      new URL(
        "../../../../drizzle/migrations/0041_protect_driver_account_binding.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
});
after(() => {
  if (started) command("pg_ctl", ["-D", join(dir, "data"), "-m", "immediate", "-w", "stop"]);
  rmSync(dir, { recursive: true, force: true });
});

test("owners may create unbound driver records", () => {
  assert.equal(
    sql(`BEGIN; ${actor} INSERT INTO drivers VALUES (3,NULL,'Driver');
    SELECT user_id IS NULL FROM drivers WHERE id=3; ROLLBACK;`).includes("t"),
    true,
  );
});
test("owners cannot insert driver records linked to themselves or another account", () => {
  for (const id of [self, other]) denied(`INSERT INTO drivers VALUES (3,'${id}','Driver')`);
});
test("owners cannot bind, replace or clear a driver account", () => {
  for (const statement of [
    `UPDATE drivers SET user_id='${self}' WHERE id=1`,
    `UPDATE drivers SET user_id='${other}' WHERE id=1`,
    `UPDATE drivers SET user_id='${self}' WHERE id=2`,
    "UPDATE drivers SET user_id=NULL WHERE id=2",
  ])
    denied(statement);
});
test("ordinary edits preserve existing driver bindings", () => {
  assert.equal(
    sql(`BEGIN; ${actor} UPDATE drivers SET full_name='Edited' WHERE id=2;
    SELECT full_name || ':' || user_id FROM drivers WHERE id=2; ROLLBACK;`).includes(
      `Edited:${other}`,
    ),
    true,
  );
});
test("trusted server can bind and unlink a driver", () => {
  assert.equal(
    sql(`BEGIN; SET LOCAL ROLE service_role;
    UPDATE drivers SET user_id='${self}' WHERE id=1;
    SELECT user_id FROM drivers WHERE id=1;
    UPDATE drivers SET user_id=NULL WHERE id=1;
    SELECT user_id IS NULL FROM drivers WHERE id=1; ROLLBACK;`).includes(self),
    true,
  );
});
