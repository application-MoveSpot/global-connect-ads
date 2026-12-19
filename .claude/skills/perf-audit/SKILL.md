# Skill : `/perf-audit` — Audit Performance & Qualité Visuelle MoveSpot

Automatise l'audit de performance, le contrôle des Core Web Vitals, l'analyse du bundle et la détection de régressions visuelles pour **MoveSpot** (`https://move-spot.com`).

---

## Déclenchement

- `/perf-audit` → Audit complet (toutes les dimensions ci-dessous)
- `/perf-audit lighthouse` → Core Web Vitals sur les routes critiques uniquement
- `/perf-audit bundle` → Analyse taille du bundle JS/CSS
- `/perf-audit images` → Détecte les images non optimisées dans le code
- `/perf-audit n+1` → Détecte les patterns Supabase N+1 dans le code
- `/perf-audit ci` → Crée / met à jour le workflow GitHub Actions `perf.yml`

---

## Seuils officiels (budgets non négociables)

| Métrique | Seuil cible | Seuil bloquant |
|---|---|---|
| **LCP** (Largest Contentful Paint) | ≤ 2,5 s | > 4 s |
| **INP** (Interaction to Next Paint) | ≤ 200 ms | > 500 ms |
| **CLS** (Cumulative Layout Shift) | ≤ 0,1 | > 0,25 |
| **FCP** (First Contentful Paint) | ≤ 1,8 s | > 3 s |
| **Score Lighthouse Perf** | ≥ 85 | < 70 |
| **Score Lighthouse Accessibilité** | ≥ 90 | < 80 |
| **JS bundle initial** | ≤ 350 KB gzip | > 500 KB gzip |
| **CSS bundle initial** | ≤ 50 KB gzip | > 100 KB gzip |
| **Images sans lazy load** | 0 au-dessus du fold | — |

---

## Routes critiques à auditer systématiquement

```
/                        → Landing page (trafic organique maximal)
/annonceurs              → Tunnel annonceur (conversion principale)
/proprietaires           → Tunnel propriétaire (recrutement)
/annonceur/dashboard     → Dashboard authentifié (perf perçue)
/proprietaire/dashboard  → Dashboard propriétaire
```

---

## 1 — Audit Lighthouse CI

### Commandes locales

```bash
# Installer lhci une seule fois
npm install -g @lhci/cli

# Build prod local
npm run build

# Lancer Lighthouse sur la preview Lovable (pas de build local requis)
lhci collect \
  --url="https://id-preview--6602bfc2-6e2e-40ba-b6c6-422637ac09e4.lovable.app/" \
  --url="https://id-preview--6602bfc2-6e2e-40ba-b6c6-422637ac09e4.lovable.app/annonceurs" \
  --url="https://id-preview--6602bfc2-6e2e-40ba-b6c6-422637ac09e4.lovable.app/proprietaires" \
  --numberOfRuns=3

lhci assert --config=.lighthouserc.json
```

### Configuration `.lighthouserc.json` (à créer à la racine)

```json
{
  "ci": {
    "collect": {
      "numberOfRuns": 3,
      "settings": {
        "preset": "desktop",
        "throttlingMethod": "simulate"
      }
    },
    "assert": {
      "preset": "lighthouse:recommended",
      "assertions": {
        "categories:performance": ["error", { "minScore": 0.85 }],
        "categories:accessibility": ["error", { "minScore": 0.90 }],
        "first-contentful-paint": ["warn", { "maxNumericValue": 1800 }],
        "largest-contentful-paint": ["error", { "maxNumericValue": 2500 }],
        "cumulative-layout-shift": ["error", { "maxNumericValue": 0.1 }],
        "total-blocking-time": ["warn", { "maxNumericValue": 300 }],
        "uses-optimized-images": ["warn", {}],
        "uses-webp-images": ["warn", {}],
        "uses-lazy-loading": ["warn", {}],
        "unused-javascript": ["warn", { "maxNumericValue": 100000 }],
        "unused-css-rules": ["warn", { "maxNumericValue": 20000 }]
      }
    }
  }
}
```

---

## 2 — Analyse Bundle (vite-bundle-visualizer)

### Commande

```bash
# Génère le rapport HTML dans dist/stats.html
npx vite-bundle-visualizer --template treemap

# Alternative : rollup-plugin-visualizer (déjà dans vite.config si présent)
npm run build -- --reportCompressedSize
```

### Patterns d'alerte à détecter dans le code

```bash
# Imports trop lourds non lazy-loadés dans une route
grep -rn "^import.*from \"recharts\"\|^import.*from \"mapbox-gl\"\|^import.*from \"leaflet\"\|^import.*from \"@mapbox\"" src/routes/ \
  | grep -v "lazy\|dynamic"

# Composants lourds non lazy dans le dashboard admin
grep -n "^import {" src/routes/admin.dashboard.tsx | wc -l
# Si > 40 imports statiques sur une seule route → signaler
```

### Librairies lourdes — règle de lazy loading obligatoire

| Librairie | Poids gzip | Règle |
|---|---|---|
| `mapbox-gl` | ~240 KB | `React.lazy()` + route guard |
| `recharts` | ~90 KB | `React.lazy()` si absent du fold |
| `leaflet` | ~40 KB | `React.lazy()` + dynamic import |
| `@mapbox/mapbox-gl-draw` | ~60 KB | Lazy obligatoire |
| `ai` SDK | ~30 KB | Edge Function uniquement, jamais client |

---

## 3 — Images non optimisées

### Scan automatique

```bash
# Images statiques non WebP/AVIF dans public/
find public/ -name "*.png" -o -name "*.jpg" -o -name "*.jpeg" 2>/dev/null \
  | while read f; do
      size=$(stat -c%s "$f" 2>/dev/null || stat -f%z "$f")
      [ "$size" -gt 50000 ] && echo "⚠️  $f ($(( size / 1024 )) KB) → convertir en WebP"
    done

# Balises <img> sans loading="lazy" sous le fold
grep -rn "<img" src/ --include="*.tsx" | grep -v "loading=" | grep -v "above-the-fold"

# Images sans dimension explicite (risque CLS)
grep -rn "<img" src/ --include="*.tsx" | grep -v "width=\|className=.*w-\|style="
```

### Pattern correct (à prescrire dans les PRs)

```tsx
// ✅ Correct
<img
  src="/hero.webp"
  width={800}
  height={600}
  loading="lazy"
  decoding="async"
  alt="Description"
  className="w-full h-auto"
/>

// ❌ À corriger
<img src="/hero.png" />
```

---

## 4 — Détection Supabase N+1

### Patterns N+1 à chercher

```bash
# Pattern 1 : .select() dans une boucle / .map()
grep -rn "\.from(" src/hooks/ src/lib/ src/routes/ --include="*.ts" --include="*.tsx" \
  | grep -B5 "\.map\|forEach\|for.*of" | head -40

# Pattern 2 : RPC appelée plusieurs fois au lieu d'un JOIN
grep -rn "\.rpc(" src/ --include="*.ts" --include="*.tsx" \
  | awk -F: '{print $1}' | sort | uniq -c | sort -rn | head -10
```

### Anti-patterns fréquents dans MoveSpot

```typescript
// ❌ N+1 : charge les vehicles puis fait un appel par vehicle
const vehicles = await supabase.from('vehicles').select('id');
for (const v of vehicles.data) {
  const pos = await supabase.from('vehicle_positions').select().eq('vehicle_id', v.id);
}

// ✅ Correct : JOIN en une requête
const vehicles = await supabase
  .from('vehicles')
  .select('id, vehicle_positions(lat, lng, updated_at)');
```

### Sélects trop larges (sur-fetch)

```bash
# .select('*') sur des tables volumineuses
grep -rn "\.select\(\"\*\"\)\|\.select\('\*'\)" src/ --include="*.ts" --include="*.tsx" \
  | grep -v "test\|spec\|mock" \
  | grep "vehicles\|wallet_transactions\|campaign_requests\|brief_proposals"
```

---

## 5 — Workflow GitHub Actions (perf.yml)

Créer ou mettre à jour `.github/workflows/perf.yml` :

```yaml
name: Perf Audit

on:
  pull_request:
    branches: [main]
    paths:
      - 'src/**'
      - 'public/**'
      - 'vite.config.*'
      - 'package*.json'

concurrency:
  group: perf-${{ github.ref }}
  cancel-in-progress: true

jobs:
  bundle-size:
    name: Bundle Size Check
    runs-on: ubuntu-latest
    timeout-minutes: 10
    permissions:
      contents: read
      pull-requests: write

    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm

      - name: Install
        run: npm ci --legacy-peer-deps

      - name: Build + measure
        run: |
          npm run build
          echo "## Bundle Size Report" >> $GITHUB_STEP_SUMMARY
          echo "" >> $GITHUB_STEP_SUMMARY
          echo "| File | Size (gzip) | Status |" >> $GITHUB_STEP_SUMMARY
          echo "|---|---|---|" >> $GITHUB_STEP_SUMMARY
          find .output -name "*.js" -o -name "*.css" 2>/dev/null | sort | while read f; do
            raw=$(wc -c < "$f")
            gz=$(gzip -c "$f" | wc -c)
            kb=$(( gz / 1024 ))
            if [ "$kb" -gt 500 ]; then status="❌ TROP LOURD"; elif [ "$kb" -gt 350 ]; then status="⚠️ Attention"; else status="✅"; fi
            echo "| \`$(basename $f)\` | ${kb} KB | $status |" >> $GITHUB_STEP_SUMMARY
          done
        env:
          VITE_SUPABASE_URL: ${{ secrets.VITE_SUPABASE_URL }}
          VITE_SUPABASE_PUBLISHABLE_KEY: ${{ secrets.VITE_SUPABASE_PUBLISHABLE_KEY }}
          VITE_PAYMENTS_CLIENT_TOKEN: ${{ secrets.VITE_PAYMENTS_CLIENT_TOKEN }}
          VITE_VAPID_PUBLIC_KEY: ${{ secrets.VITE_VAPID_PUBLIC_KEY }}
          NODE_OPTIONS: --max-old-space-size=4096

  image-audit:
    name: Image Optimization Check
    runs-on: ubuntu-latest
    timeout-minutes: 5
    permissions:
      contents: read
      pull-requests: write

    steps:
      - uses: actions/checkout@v4

      - name: Detect unoptimized images
        run: |
          echo "## Image Audit" >> $GITHUB_STEP_SUMMARY
          echo "" >> $GITHUB_STEP_SUMMARY
          ISSUES=0
          # PNG/JPG > 50KB dans public/
          find public/ -name "*.png" -o -name "*.jpg" -o -name "*.jpeg" 2>/dev/null | while read f; do
            size=$(stat -c%s "$f" 2>/dev/null || echo 0)
            if [ "$size" -gt 51200 ]; then
              echo "- ⚠️ \`$f\` $(( size / 1024 ))KB → convertir en WebP" >> $GITHUB_STEP_SUMMARY
              ISSUES=$((ISSUES+1))
            fi
          done
          # <img> sans loading=lazy
          MISSING_LAZY=$(grep -rn "<img" src/ --include="*.tsx" | grep -v "loading=\|IntersectionObserver" | wc -l)
          if [ "$MISSING_LAZY" -gt 0 ]; then
            echo "- ⚠️ $MISSING_LAZY balise(s) \`<img>\` sans \`loading=\"lazy\"\`" >> $GITHUB_STEP_SUMMARY
          fi
          echo "" >> $GITHUB_STEP_SUMMARY
          if [ "$ISSUES" -eq 0 ] && [ "$MISSING_LAZY" -eq 0 ]; then
            echo "✅ Aucun problème d'image détecté" >> $GITHUB_STEP_SUMMARY
          fi

  n1-check:
    name: Supabase N+1 Detection
    runs-on: ubuntu-latest
    timeout-minutes: 5
    permissions:
      contents: read
      pull-requests: write

    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0

      - name: Detect N+1 patterns in changed files
        run: |
          echo "## Supabase N+1 Check" >> $GITHUB_STEP_SUMMARY
          CHANGED=$(git diff --name-only origin/main...HEAD | grep -E "\.(ts|tsx)$" || true)
          if [ -z "$CHANGED" ]; then
            echo "✅ Aucun fichier TypeScript modifié" >> $GITHUB_STEP_SUMMARY
            exit 0
          fi
          ISSUES=0
          for f in $CHANGED; do
            [ -f "$f" ] || continue
            # .from() dans un .map() (N+1)
            if grep -q "\.from(" "$f" && grep -q "\.map\|forEach" "$f"; then
              LINES=$(grep -n "\.from(" "$f" | head -3)
              echo "- ⚠️ \`$f\` — possible N+1 : \`.from()\` + \`.map()\`" >> $GITHUB_STEP_SUMMARY
              ISSUES=$((ISSUES+1))
            fi
            # .select('*') sur table volumineuse
            if grep -qE "\.select\(['\"]\\*['\"]" "$f"; then
              echo "- ℹ️ \`$f\` — \`.select('*')\` détecté, vérifier sur-fetch" >> $GITHUB_STEP_SUMMARY
            fi
          done
          [ "$ISSUES" -eq 0 ] && echo "✅ Aucun pattern N+1 détecté" >> $GITHUB_STEP_SUMMARY
```

---

## Workflow `/perf-audit` complet (séquence d'actions)

Quand ce skill est invoqué sans argument :

1. **Scan bundle** → `grep -rn "^import" src/routes/ --include="*.tsx"` sur chaque route critique, détecter les imports lourds non lazy
2. **Scan images** → commandes de la section 3
3. **Scan N+1** → commandes de la section 4
4. **Vérifier `.lighthouserc.json`** → créer s'il n'existe pas
5. **Vérifier `.github/workflows/perf.yml`** → créer s'il n'existe pas
6. **Rapport synthèse** → liste priorisée des corrections (CRITIQUE / AVERTISSEMENT / INFO)
7. **PR GitHub** → une PR par dimension si les corrections sont automatisables

---

## Corrections automatisables (applicables sans demande)

| Problème | Fix automatique |
|---|---|
| `<img src=...>` sans `loading="lazy"` sous le fold | Ajouter `loading="lazy" decoding="async"` |
| Import lourd statique dans une route | Wrapper en `React.lazy(() => import(...))` + `<Suspense>` |
| `.select('*')` sur table volumineuse connue | Remplacer par la liste de colonnes nécessaires |
| `.lighthouserc.json` absent | Créer avec la config section 1 |
| `perf.yml` absent | Créer avec le workflow section 5 |

---

## Faux positifs connus

- `<img>` dans les composants `above-the-fold` (hero, logo) → pas de `loading="lazy"` requis
- `.select('*')` dans les Edge Functions → OK car côté serveur
- Imports `mapbox-gl` dans `FleetMap.tsx` → déjà lazy-loadé via route guard TanStack Router
- Bundle `admin.dashboard.tsx` lourd → acceptable, route admin non-publique

---

## Références

- [Core Web Vitals Google](https://web.dev/vitals/)
- [Lighthouse CI docs](https://github.com/GoogleChrome/lighthouse-ci)
- [Vite bundle-visualizer](https://github.com/btd/rollup-plugin-visualizer)
- [Supabase performance tips](https://supabase.com/docs/guides/database/query-optimization)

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
