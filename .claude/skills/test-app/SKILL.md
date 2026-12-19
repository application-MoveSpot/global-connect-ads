# Skill : `/test-app` — Agent de Tests MoveSpot

Agent autonome qui lance, analyse et corrige les tests de l'application MoveSpot.
Couvre : tests unitaires, E2E Playwright, régressions sécurité.

---

## Déclenchement

```
/test-app              → suite complète (unit + E2E)
/test-app unit         → tests unitaires uniquement
/test-app e2e          → Playwright E2E uniquement
/test-app e2e <spec>   → un fichier spec précis (ex: /test-app e2e signup)
/test-app quick        → smoke tests rapides (no-white-screen + admin-protection)
/test-app fix          → analyser les échecs et proposer/appliquer les corrections
/test-app new <parcours> → générer un nouveau spec pour le parcours décrit
```

---

## Protocole d'exécution

### 1. Vérifications préalables

```bash
# S'assurer qu'on est sur la bonne branche
git branch --show-current   # doit être claude/new-session-lbpihv ou une branche claude/*

# Vérifier que le build est à jour (CI utilise .output/server/)
# Si pas de .output/server/ ou si des fichiers source ont changé depuis le dernier build :
npm run build 2>&1 | tail -20
```

### 2. Lancer les tests unitaires

```bash
npm test 2>&1
# Résultat attendu : tous ✓ (skips acceptés si secrets absents)
```

### 3. Lancer les tests E2E

**En session CCR (cloud) :**
```bash
# Le binaire Chromium pré-installé est à /opt/pw-browsers/chromium-*/chrome-linux/chrome
# playwright.config.ts le détecte automatiquement via existsSync()

# Mode rapide (smoke) :
node node_modules/@playwright/test/cli.js test e2e/no-white-screen.spec.ts e2e/admin-protection.spec.ts --trace off

# Suite complète :
node node_modules/@playwright/test/cli.js test --trace off 2>&1

# Un seul fichier :
node node_modules/@playwright/test/cli.js test e2e/<spec>.spec.ts --trace off
```

**Variables d'environnement requises :**
```
VITE_SUPABASE_URL=https://phononlhfyljhhhvlmrm.supabase.co
VITE_SUPABASE_ANON_KEY=<clé anonyme>
VITE_PAYMENTS_CLIENT_TOKEN=<token Lovable>
```
Si absentes → les tests passent en mode "mock" (injectSession, pas d'appels Supabase réels).

---

## Analyse des échecs

Après `npm run test:e2e` :

1. **Lire la sortie** : chaque échec indique `Error:` + ligne + nom du test.

2. **Consulter les screenshots** (générés automatiquement sur échec) :
   ```bash
   ls test-results/   # screenshots PNG par test échoué
   ```

3. **Ouvrir le rapport HTML** :
   ```bash
   node node_modules/@playwright/test/cli.js show-report e2e/report
   # ou lire e2e/report/index.html
   ```

4. **Catégoriser l'échec** :

| Symptôme | Cause probable | Action |
|---|---|---|
| `Timeout waiting for selector` | Sélecteur cassé par refactor UI | Mettre à jour le sélecteur |
| `page.goto` → redirect auth | Route protégée, session manquante | Ajouter `injectSession()` dans le test |
| `expect(page).toHaveURL` échoue | Redirect vers `/` ou `/login` | Vérifier la logique d'auth dans le composant |
| `Cannot find element` | `data-testid` absent ou renommé | Re-chercher le testid dans le composant |
| Erreur console React | Bug JS dans le composant | Corriger le composant, pas le test |
| `net::ERR_CONNECTION_REFUSED` | Serveur pas démarré | Relancer avec `--webServer` ou démarrer `npm run dev` |

---

## Écriture de nouveaux specs

### Template de base

```typescript
// e2e/<nom-du-parcours>.spec.ts
import { test, expect } from "@playwright/test";
import { injectSession, waitForHydration } from "./helpers";

test.describe("<Nom du parcours>", () => {
  test("<description précise>", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", msg => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    // 1. Naviguer (injecter session si route protégée)
    await injectSession(page, "annonceur"); // ou "proprietaire" | "driver" | "admin"
    await page.goto("/annonceur/dashboard");
    await waitForHydration(page);

    // 2. Asserter l'état initial
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    // 3. Interagir
    await page.getByRole("button", { name: /créer/i }).click();

    // 4. Asserter l'état final
    await expect(page.getByText(/succès/i)).toBeVisible({ timeout: 8_000 });

    // 5. Zéro erreur console
    expect(errors.filter(e => !e.includes("Warning:"))).toHaveLength(0);

    // 6. Vérification mobile obligatoire
    await page.setViewportSize({ width: 375, height: 812 });
    await expect(page.getByRole("main")).toBeVisible();
    const scrollWidth = await page.locator("html").evaluate(el => el.scrollWidth);
    expect(scrollWidth).toBeLessThanOrEqual(385); // 375 + marge 10px
  });
});
```

### Règles d'écriture

- **Un test = un scénario complet** (pas de dépendances entre tests).
- **Pas de `page.waitForTimeout`** sauf après une animation connue (≤ 500 ms).
- **Préférer `getByRole` / `getByLabel` / `getByText`** aux sélecteurs CSS fragiles.
- **`data-testid`** uniquement pour les éléments sans rôle accessible clair.
- **Zéro compte réel créé** : utiliser `injectSession()` pour simuler l'auth.
- **Toujours tester le mobile 375px** à la fin de chaque test UI.

---

## Couverture actuelle (16 specs)

| Fichier | Parcours couvert |
|---|---|
| `signup.spec.ts` | Inscription annonceur + propriétaire |
| `no-white-screen.spec.ts` | Smoke test toutes les routes |
| `admin-protection.spec.ts` | Accès /admin interdit sans auth admin |
| `advertiser-referral-regression.spec.ts` | Anti-self-referral annonceur |
| `brief-submission.spec.ts` | Soumission brief annonceur |
| `brief-proposal.spec.ts` | Réponse à un brief (propriétaire) |
| `campaign-activation.spec.ts` | Activation de campagne |
| `payment-wallet.spec.ts` | Recharge portefeuille |
| `wallet-checkout.spec.ts` | Paiement campagne |
| `proprietaire-fleet.spec.ts` | Gestion flotte propriétaire |
| `driver-registration.spec.ts` | Inscription chauffeur |
| `advertiser-messages.spec.ts` | Messagerie annonceur (test de fumée) |
| `dashboards-i18n.spec.ts` | Internationalisation dashboards |
| `nav-header.spec.ts` | Navigation header |
| `css-safety.spec.ts` | Overflow horizontal / styles critiques |
| `mocks/` | Fixtures partagées |

---

## Gaps de couverture à combler en priorité

1. **Parcours poseur complet** (upload 4 photos de pose) — pas encore couvert
2. **Campagne GPS avec dessin de zone** (Leaflet/Turf) — complexe, risque régression
3. **Paiement Stripe Connect (propriétaire)** — mock Stripe requis
4. **Notifications push** — nécessite service worker mock
5. **Referral owner (table referrals)** — ajouté en sécurité, pas encore en E2E

---

## Checklist avant de marquer "tests OK"

- [ ] `npm test` → zéro échec (hors skip secrets)
- [ ] `npm run test:e2e` (quick) → no-white-screen + admin-protection verts
- [ ] `npm run test:e2e` (full) → ≤ 2 flaky retries, 0 vrai échec
- [ ] Screenshots : aucun screenshot dans `test-results/` (tout vert = pas de screenshots)
- [ ] Zéro `console.error` dans les tests (hors `Warning:`)
- [ ] Mobile 375px : scrollWidth ≤ 385px sur toutes les routes testées

---

## GitHub Actions CI

Le workflow `.github/workflows/e2e.yml` tourne sur chaque PR :

```bash
# Déclencher manuellement (workflow_dispatch) :
gh workflow run e2e.yml

# Voir les runs récents :
gh run list --workflow=e2e.yml --limit=5

# Télécharger le rapport d'un run :
gh run download <run-id> --name playwright-report
```

---

## Sécurité — Règles pour les tests

- **Jamais de vrais secrets** dans les specs : utiliser des tokens factices `"test-token"`.
- **`injectSession()`** simule l'auth localement sans appel Supabase réel.
- **Pas de DELETE / TRUNCATE** dans les fixtures : les tests sont read-only ou mockés.
- **Pas de `eval()` / `page.evaluate()` avec contenu utilisateur** non sanitisé.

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
