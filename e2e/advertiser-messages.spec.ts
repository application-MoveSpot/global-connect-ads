/**
 * E2E — Messagerie annonceur (test de fumée)
 *
 * Vérifie la vraie page /advertiser/messages avec des données Supabase simulées :
 *  - sans session, la page renvoie vers l'inscription annonceur ;
 *  - avec une session, la liste des conversations se charge ;
 *  - l'ouverture d'une conversation affiche ses messages et le champ de saisie.
 *
 * Les fonctions IA (résumé, réponses suggérées, traduction, modération) sont couvertes
 * par les tests unitaires de src/hooks/__tests__/ai-chat.test.ts.
 */

import { test, expect, type Page } from "@playwright/test";
import { injectSession } from "./helpers";

const BRIEF_ID = "11111111-1111-4111-8111-111111111111";
const BRIEF_TITLE = "Campagne test messagerie";
const MESSAGE_BODY = "Bonjour, je peux poser le vinyle vendredi.";

function json(body: unknown) {
  return { status: 200, contentType: "application/json", body: JSON.stringify(body) };
}

// Un seul jeu de données sert la liste des conversations et le détail d'une conversation :
// il contient les colonnes lues par les deux requêtes.
async function mockMessagingData(page: Page) {
  await page.route("**/rest/v1/rpc/check_beta_access*", (route) => route.fulfill(json(true)));
  await page.route("**/rest/v1/advertiser_briefs*", (route) =>
    route.fulfill(json([{ id: BRIEF_ID, title: BRIEF_TITLE }])),
  );
  await page.route("**/rest/v1/messages*", (route) =>
    route.fulfill(
      json([
        {
          id: "22222222-2222-4222-8222-222222222222",
          brief_id: BRIEF_ID,
          proposal_id: null,
          sender_id: "00000000-0000-0000-0000-000000000009",
          sender_role: "owner",
          body: MESSAGE_BODY,
          created_at: "2026-12-01T10:00:00.000Z",
          read_at: null,
        },
      ]),
    ),
  );
}

test.describe("Messagerie annonceur — test de fumée", () => {
  test("sans session, renvoie vers l'inscription annonceur", async ({ page }) => {
    await page.goto("/advertiser/messages", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/inscription|auth|login/, { timeout: 15_000 });
  });

  test("avec une session, la liste des conversations se charge", async ({ page }) => {
    await injectSession(page, "annonceur");
    await mockMessagingData(page);
    await page.goto("/advertiser/messages", { waitUntil: "domcontentloaded" });

    await expect(page).toHaveURL(/\/advertiser\/messages/);
    await expect(page.getByText(BRIEF_TITLE)).toBeVisible({ timeout: 15_000 });
  });

  test("ouvrir une conversation affiche ses messages et le champ de saisie", async ({ page }) => {
    await injectSession(page, "annonceur");
    await mockMessagingData(page);
    await page.goto("/advertiser/messages", { waitUntil: "domcontentloaded" });

    await page.getByText(BRIEF_TITLE).first().click();

    await expect(page.getByText(MESSAGE_BODY).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("chat-message-input")).toBeVisible();
  });
});
