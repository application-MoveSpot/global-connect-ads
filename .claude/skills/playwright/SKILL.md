# Skill : Tests End-to-End Automatisés Playwright — MoveSpot

Scénarios E2E pour sécuriser les 4 parcours critiques MoveSpot avant chaque mise en production.
Lis ce fichier avant d'écrire, de modifier ou de déboguer un test Playwright.

---

## Configuration de base

```ts
// playwright.config.ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
    trace: "off",           // /caveman : pas de traces sauf --trace on
    screenshot: "only-on-failure",
    video: "off",
  },
  projects: [
    { name: "mobile-375", use: { ...devices["iPhone SE"] } },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
});
```

---

## Parcours 1 — Inscription Annonceur

```ts
// e2e/annonceur-inscription.spec.ts
test("inscription annonceur complète", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });

  await page.goto("/annonceur/inscription");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  // Remplir le formulaire
  await page.getByLabel(/nom complet/i).fill("Jean Dupont");
  await page.getByLabel(/email/i).fill(`test+${Date.now()}@movespot-test.fr`);
  await page.getByLabel(/mot de passe/i).fill("TestMoveSpot2026!");

  // CGU + RGPD (obligatoires)
  await page.getByRole("checkbox", { name: /conditions/i }).check();
  await page.getByRole("button", { name: /créer mon compte/i }).click();

  // Doit rediriger vers le dashboard annonceur
  await expect(page).toHaveURL(/\/annonceur/, { timeout: 10_000 });
  expect(errors).toHaveLength(0);

  // Vérification mobile 375px
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(page.getByRole("main")).toBeVisible();
  expect(await page.locator("html").evaluate(el => el.scrollWidth)).toBeLessThanOrEqual(375);
});
```

---

## Parcours 2 — Inscription Propriétaire Véhicule

```ts
// e2e/proprietaire-inscription.spec.ts
test("inscription propriétaire + ajout véhicule", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });

  await page.goto("/proprietaire/inscription");

  await page.getByLabel(/nom complet/i).fill("Marie Martin");
  await page.getByLabel(/email/i).fill(`proprio+${Date.now()}@movespot-test.fr`);
  await page.getByLabel(/téléphone/i).fill("0690000001");
  await page.getByRole("checkbox", { name: /conditions/i }).check();
  await page.getByRole("button", { name: /continuer/i }).click();

  // Étape véhicule
  await expect(page.getByText(/mon véhicule/i)).toBeVisible({ timeout: 8_000 });
  await page.getByLabel(/type de véhicule/i).selectOption("taxi");
  await page.getByLabel(/marque/i).fill("Toyota");
  await page.getByLabel(/modèle/i).fill("Prius");

  // Pas d'erreur console
  expect(errors.filter(e => !e.includes("Warning"))).toHaveLength(0);
});
```

---

## Parcours 3 — Poseur : Upload 4 photos de validation

```ts
// e2e/poseur-photos-validation.spec.ts
test("poseur upload 4 photos de pose", async ({ page }) => {
  // Authentifié en tant que poseur (fixture)
  await page.goto("/provider/missions");
  await page.getByRole("tab", { name: /mes missions/i }).click();

  // Ouvre le modal de livraison
  const card = page.locator("[data-testid='mission-card']").first();
  await card.getByRole("button", { name: /livrer/i }).click();

  // Upload 4 photos (avant, arrière, conducteur, passager)
  const fileInput = page.locator('input[type="file"]');
  await fileInput.setInputFiles([
    "e2e/fixtures/pose-avant.jpg",
    "e2e/fixtures/pose-arriere.jpg",
    "e2e/fixtures/pose-conducteur.jpg",
    "e2e/fixtures/pose-passager.jpg",
  ]);

  await expect(page.getByText(/4 fichier/i)).toBeVisible();
  await page.getByRole("button", { name: /confirmer la livraison/i }).click();

  // Statut mis à jour
  await expect(card.getByText(/livré/i)).toBeVisible({ timeout: 10_000 });
});
```

---

## Parcours 4 — Créatif (Graphiste / Vidéaste)

```ts
// e2e/creatif-mission.spec.ts
test("créatif : livraison d'une mission graphique", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });

  await page.goto("/provider/missions");
  await page.getByRole("tab", { name: /missions créatives/i }).click();

  const mission = page.locator("[data-testid='creative-mission-card']").first();
  await mission.getByRole("button", { name: /démarrer/i }).click();
  await expect(mission.getByText(/en cours/i)).toBeVisible({ timeout: 5_000 });

  await mission.getByRole("button", { name: /livrer/i }).click();
  const fileInput = page.locator('input[type="file"]');
  await fileInput.setInputFiles(["e2e/fixtures/creation-graphique.pdf"]);
  await page.getByPlaceholder(/note/i).fill("Voici ma proposition de création.");
  await page.getByRole("button", { name: /confirmer/i }).click();

  await expect(mission.getByText(/livré/i)).toBeVisible({ timeout: 10_000 });
  expect(errors.filter(e => !e.includes("Warning"))).toHaveLength(0);

  // Vérification mobile 375px
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.locator("html").evaluate(el => el.scrollWidth)).toBeLessThanOrEqual(375);
});
```

---

## Commandes

```bash
npm run test:e2e                    # tous les tests
npm run test:e2e -- --project=mobile-375   # mobile uniquement
npm run test:e2e -- --trace on      # activer les traces (debug)
npx playwright show-report          # rapport HTML
```

---

## Checklist avant chaque mise en production
- [ ] Parcours 1 (Annonceur) : vert sur mobile + desktop
- [ ] Parcours 2 (Propriétaire) : vert sur mobile + desktop
- [ ] Parcours 3 (Poseur 4 photos) : vert
- [ ] Parcours 4 (Créatif) : vert
- [ ] Zéro erreur console (hors `Warning:`)
- [ ] Zéro overflow horizontal à 375px

## RGPD (obligatoire)

Tout agent qui touche à des données personnelles (clients, chauffeurs, propriétaires, prestataires,
prospects) applique le RGPD. Source unique : page `/confidentialite` (`src/routes/confidentialite.tsx`).
- **Minimisation** : ne lire, produire ou conserver que le strict nécessaire ; aucune donnée personnelle réelle dans un commit, une PR, un log ou un livrable public.
- **Masquage** : e-mail = 3 premiers caractères + `***@` + domaine ; jamais de téléphone, plaque, IBAN ni pièce d'identité en clair.
- **Services externes et IA** : aucune donnée personnelle envoyée à un tiers ou à un LLM sans `sanitizePII()` ; aucune donnée client pour entraîner un modèle.
- **Finalité et prospection** : pas de réutilisation hors finalité ; démarchage limité aux coordonnées professionnelles publiques, source indiquée, désinscription immédiate.
- **Droits** (accès, rectification, effacement, portabilité, opposition) : renvoyer vers `/confidentialite` et `/suppression-compte` ; ne jamais refuser ni contourner une demande.
- **Violation** : toute fuite suspectée est signalée aussitôt au fondateur (notification CNIL sous 72 h : sa décision).
- Information absente (durée, destinataire, contact) : `[À CONFIRMER]`, ne jamais l'inventer.

## Mentions légales (obligatoire)

Tout contenu destiné au public (page, e-mail, PDF, deck, vidéo, publication, facture, contrat) porte
`MoveSpot EI · SIREN 804 671 444 · Baie-Mahault`. MoveSpot est un entrepreneur individuel : jamais « société », « SAS » ni « salariés ».
Texte complet : page `/mentions-legales`, résumé dans le skill `movespot-project`. Ne jamais
l'inventer ni l'omettre ; une information absente est `[À CONFIRMER]`. Support non public (analyse
interne, code) : sans objet.
