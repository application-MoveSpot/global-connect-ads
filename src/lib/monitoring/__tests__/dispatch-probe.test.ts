import { test } from "node:test";
import assert from "node:assert/strict";
import { dispatchProbe } from "../dispatch-probe.ts";

const TOKEN = "github_pat_" + "TESTONLY0123456789";
const noSleep = async () => {};

type Call = { url: string; init: RequestInit };

function fakeFetch(responses: Array<number | Error | { status: number; message: string }>) {
  const calls: Call[] = [];
  const impl = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    const next = responses[calls.length - 1] ?? 204;
    if (next instanceof Error) throw next;
    const { status, message } = typeof next === "number" ? { status: next, message: "" } : next;
    return new Response(status === 204 ? null : JSON.stringify({ message }), { status });
  }) as typeof fetch;
  return { impl, calls };
}

test("sans jeton, ne fait aucun appel et le signale", async () => {
  const { impl, calls } = fakeFetch([]);
  const result = await dispatchProbe({}, impl, noSleep);
  assert.deepEqual(result, { ok: false, reason: "secret GITHUB_DISPATCH_TOKEN manquant" });
  assert.equal(calls.length, 0);
});

test("un jeton vide ou blanc compte comme manquant", async () => {
  const { impl, calls } = fakeFetch([]);
  const result = await dispatchProbe({ GITHUB_DISPATCH_TOKEN: "  \n" }, impl, noSleep);
  assert.equal(result.ok, false);
  assert.equal(calls.length, 0);
});

test("lance le workflow de la sonde sur main avec le bon appel", async () => {
  const { impl, calls } = fakeFetch([204]);
  const result = await dispatchProbe({ GITHUB_DISPATCH_TOKEN: ` ${TOKEN}\n` }, impl, noSleep);
  assert.deepEqual(result, { ok: true });
  assert.equal(calls.length, 1);
  assert.equal(
    calls[0].url,
    "https://api.github.com/repos/application-MoveSpot/global-connect-ads/actions/workflows/synthetic-signup.yml/dispatches",
  );
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.body, JSON.stringify({ ref: "main" }));
  const headers = calls[0].init.headers as Record<string, string>;
  assert.equal(headers.Authorization, `Bearer ${TOKEN}`);
  assert.equal(headers["User-Agent"], "movespot-probe-scheduler");
});

test("un refus d'authentification est définitif : pas de nouvelle tentative", async () => {
  const { impl, calls } = fakeFetch([{ status: 401, message: "Bad credentials" }]);
  const result = await dispatchProbe({ GITHUB_DISPATCH_TOKEN: TOKEN }, impl, noSleep);
  assert.deepEqual(result, { ok: false, reason: "GitHub a répondu 401 : Bad credentials" });
  assert.equal(calls.length, 1);
});

test("une erreur serveur est retentée une fois", async () => {
  const { impl, calls } = fakeFetch([502, 204]);
  const result = await dispatchProbe({ GITHUB_DISPATCH_TOKEN: TOKEN }, impl, noSleep);
  assert.deepEqual(result, { ok: true });
  assert.equal(calls.length, 2);
});

test("deux erreurs serveur de suite : échec signalé après une seule relance", async () => {
  const { impl, calls } = fakeFetch([503, 503]);
  const result = await dispatchProbe({ GITHUB_DISPATCH_TOKEN: TOKEN }, impl, noSleep);
  assert.deepEqual(result, { ok: false, reason: "GitHub a répondu 503" });
  assert.equal(calls.length, 2);
});

test("une erreur réseau est retentée une fois, puis signalée", async () => {
  const { impl, calls } = fakeFetch([new Error("boom"), new Error("boom")]);
  const result = await dispatchProbe({ GITHUB_DISPATCH_TOKEN: TOKEN }, impl, noSleep);
  assert.deepEqual(result, { ok: false, reason: "GitHub injoignable (erreur réseau)" });
  assert.equal(calls.length, 2);
});

test("le message d'échec ne contient jamais le jeton", async () => {
  const { impl } = fakeFetch([{ status: 403, message: "Resource not accessible" }]);
  const result = await dispatchProbe({ GITHUB_DISPATCH_TOKEN: TOKEN }, impl, noSleep);
  assert.equal(result.ok, false);
  if (!result.ok) assert.ok(!result.reason.includes(TOKEN));
});
