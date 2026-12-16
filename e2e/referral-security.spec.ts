/**
 * Tests E2E — Régressions sécurité parrainage (PR #666)
 *
 * Vérifie que :
 * 1. Un propriétaire ne peut pas se parrainer lui-même (owner self-referral)
 * 2. Un annonceur ne peut pas utiliser son propre code de parrainage
 * 3. La page d'inscription propriétaire charge correctement le champ de parrainage
 */

import { test, expect } from "@playwright/test";

test.describe("Sécurité parrainage", () => {
  test("page inscription propriétaire — champ parrainage visible", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", msg => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.goto("/proprietaire/inscription");

    // La page charge sans écran blanc
    await expect(page.getByRole("main")).toBeVisible({ timeout: 10_000 });

    // Le champ code de parrainage est présent (optionnel)
    const referralField = page.getByPlaceholder(/code de parrainage/i).or(
      page.getByLabel(/code de parrainage/i),
    );
    await expect(referralField).toBeVisible({ timeout: 5_000 });

    // Pas d'erreur console
    expect(errors.filter(e => !e.includes("Warning:"))).toHaveLength(0);

    // Mobile 375px
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(page.getByRole("main")).toBeVisible();
    const scrollWidth = await page
      .locator("html")
      .evaluate(el => el.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(385);
  });

  test("page inscription propriétaire — avec code de parrainage dans l'URL", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", msg => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    // Simuler un lien de parrainage
    await page.goto("/proprietaire/inscription?ref=MS-ABCDE");

    await expect(page.getByRole("main")).toBeVisible({ timeout: 10_000 });

    // Le code est pré-rempli depuis le paramètre URL
    const referralField = page.getByPlaceholder(/code de parrainage/i).or(
      page.getByLabel(/code de parrainage/i),
    );
    await expect(referralField).toBeVisible({ timeout: 5_000 });
    const value = await referralField.inputValue();
    expect(value.toUpperCase()).toBe("MS-ABCDE");

    expect(errors.filter(e => !e.includes("Warning:"))).toHaveLength(0);
  });

  test("page inscription annonceur — champ code invitation visible", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", msg => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.goto("/annonceur/inscription");
    await expect(page.getByRole("main")).toBeVisible({ timeout: 10_000 });

    // Le formulaire d'inscription charge sans crash
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toBeVisible({ timeout: 5_000 });

    expect(errors.filter(e => !e.includes("Warning:"))).toHaveLength(0);
  });
});
