/**
 * Tests E2E — Parrainage : pages d'inscription
 *
 * Vérifie que :
 * 1. La page d'inscription propriétaire (étape Profil) affiche le champ de code de parrainage
 * 2. Un lien de parrainage (?ref=…) pré-remplit ce champ
 * 3. La page d'inscription annonceur charge sans erreur
 *
 * Le champ de parrainage n'apparaît qu'à l'étape Profil, donc une fois connecté : les tests
 * injectent une session factice et simulent les réponses Supabase.
 */

import { test, expect, type Page } from "@playwright/test";
import { injectSession } from "./helpers";

// Bruit attendu, sans rapport avec la page testée (réseau simulé, jeton factice, CSP en <meta>).
const IGNORED_ERRORS = [
  /Content Security Policy/i,
  /frame-ancestors/i,
  /Failed to load resource/i,
  /net::/i,
  /BetaGuard: check_beta_access/i,
  /supabase/i,
  /stripe/i,
  /mapbox/i,
  /sentry/i,
  /WebSocket/i,
  /hydrat/i,
  /did not match/i,
  /Warning:/,
];

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error" && !IGNORED_ERRORS.some((re) => re.test(msg.text()))) {
      errors.push(msg.text());
    }
  });
  page.on("pageerror", (err) => {
    if (!IGNORED_ERRORS.some((re) => re.test(err.message))) errors.push(err.message);
  });
  return errors;
}

// Session factice (cf. helpers.ts) + réponses Supabase vides : le serveur ne connaît pas le jeton.
async function mockConnectedUser(page: Page, role: "annonceur" | "proprietaire") {
  await injectSession(page, role);
  const email = role === "annonceur" ? "annonceur@movespot.fr" : "proprietaire@movespot.fr";
  await page.route("**/auth/v1/user*", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        id: "00000000-0000-0000-0000-000000000002",
        email,
        aud: "authenticated",
        role: "authenticated",
      }),
    }),
  );
  // Playwright applique la route déclarée EN DERNIER : le cas général d'abord, le particulier ensuite.
  await page.route("**/rest/v1/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: "[]" }),
  );
  await page.route("**/rest/v1/rpc/check_beta_access*", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: "true" }),
  );
}

// Le champ n'a pas de libellé rattaché : on le repère par son texte d'exemple « MS-XXXXX ».
const referralField = (page: Page) => page.getByPlaceholder(/MS-X/i);

test.describe("Parrainage — pages d'inscription", () => {
  test("page inscription propriétaire — champ parrainage visible", async ({ page }) => {
    const errors = collectErrors(page);
    await mockConnectedUser(page, "proprietaire");

    await page.goto("/owner/inscription", { waitUntil: "domcontentloaded" });

    await expect(referralField(page)).toBeVisible({ timeout: 15_000 });
    expect(errors, errors.join("\n")).toHaveLength(0);

    // Mobile 375px : pas de défilement horizontal
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(referralField(page)).toBeVisible();
    const scrollWidth = await page.locator("html").evaluate((el) => el.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(385);
  });

  test("page inscription propriétaire — avec code de parrainage dans l'URL", async ({ page }) => {
    const errors = collectErrors(page);
    await mockConnectedUser(page, "proprietaire");

    await page.goto("/owner/inscription?ref=MS-ABCDE", { waitUntil: "domcontentloaded" });

    await expect(referralField(page)).toBeVisible({ timeout: 15_000 });
    await expect(referralField(page)).toHaveValue("MS-ABCDE");
    expect(errors, errors.join("\n")).toHaveLength(0);
  });

  test("page inscription annonceur — le formulaire charge sans erreur", async ({ page }) => {
    const errors = collectErrors(page);

    await page.goto("/advertiser/inscription", { waitUntil: "domcontentloaded" });

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 15_000 });
    expect(errors, errors.join("\n")).toHaveLength(0);
  });
});

// Anciennes adresses françaises, encore présentes dans des e-mails et notifications déjà envoyés :
// elles doivent mener à l'espace actuel, avec le chemin et les paramètres conservés.
test.describe("Anciennes adresses françaises — redirections", () => {
  const cases: Array<[string, RegExp]> = [
    ["/proprietaire/inscription?ref=MS-ABCDE", /\/owner\/inscription\?ref=MS-ABCDE$/],
    ["/proprietaire/portefeuille?connect=refresh", /\/owner\/portefeuille\?connect=refresh$/],
    ["/annonceur/inscription?ref=ABC", /\/advertiser\/inscription\?ref=ABC$/],
    ["/chauffeur/espace", /\/driver\/espace$/],
    ["/prestataire", /\/provider$/],
  ];

  for (const [from, expected] of cases) {
    test(`${from} est redirigée vers l'espace actuel`, async ({ request }) => {
      const res = await request.get(from, { maxRedirects: 0 });
      expect([301, 302, 307, 308]).toContain(res.status());
      expect(res.headers()["location"] ?? "").toMatch(expected);
    });
  }
});
