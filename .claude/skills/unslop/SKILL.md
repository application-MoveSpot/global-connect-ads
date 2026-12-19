# Skill : `unslop` — Nettoyage sécurisé du code MoveSpot

Nettoie `src/` de tout code mort, duplication, `any`, et texte UI générique, **sans jamais toucher aux textes légaux ni casser de fonctionnalité active**.

## Déclenchement

`/unslop` → lance un passage complet sur `src/`

Sous-cibles optionnelles :
- `/unslop routes` → uniquement `src/routes/`
- `/unslop lib` → uniquement `src/lib/`
- `/unslop components` → uniquement `src/components/`
- `/unslop hooks` → uniquement `src/hooks/`

---

## Garde-fous permanents (non-négociables)

### 1. Zones INTERDITES — ne jamais modifier

| Chemin ou pattern | Raison |
|---|---|
| `src/routes/*mentions-legales*` | Mentions légales SIREN 804 671 444 |
| `src/routes/*cgu*`, `*cgv*` | CGU/CGV contractuelles |
| `src/routes/*confidentialite*` | Politique RGPD |
| `src/routes/*contrat-*` | Contrats générés |
| `supabase/migrations/` | Migrations DB — jamais |
| `src/integrations/supabase/types.ts` | Types générés |
| `src/routeTree.gen.ts` | Auto-généré TanStack Router |
| `.lovable/` | Config Lovable |
| `src/lib/payments/setup-fee.ts` | Barème centralisé CGV |
| Toute constante de tarif (`25`, `1.80`, `49`, `70`, `17.50`) | Tarifs officiels MoveSpot |

### 2. Sécurité agentique (BLA)

- **Jamais de secret en dur** : interdiction de `sk_test_`, `sk_live_`, `service_role`, toute clé API.
- **Jamais de concaténation directe** dans les prompts LLM : toute donnée utilisateur passe par `sanitizePII()`.
- **Jamais de `git push --force`** ni d'action irréversible sans confirmation explicite.
- Avant tout commit : `npx tsc --noEmit` → **0 erreur** obligatoire.

### 3. RGPD

- Toute mention de données personnelles (email, téléphone, SIRET, plaque) dans les commentaires → remplacer par un placeholder générique, jamais supprimer la logique de traitement sous-jacente.
- Ne pas modifier les handlers d'opt-out, de suppression de compte ou de consentement.

---

## Règles de nettoyage

### A — Code mort

**Supprimer sans hésiter :**
- Composants importés mais jamais utilisés dans le JSX (`import Foo from '...'` sans `<Foo`)
- Exports nommés non référencés dans tout `src/`
- Fonctions locales jamais appelées (vérifier sur tout `src/`)
- `console.log`, `console.error`, `console.warn` de debug (sauf dans les Edge Functions et les tests)
- Variables déclarées et jamais lues
- Commentaires `// TODO`, `// FIXME`, `// HACK` anciens (> 3 mois dans le contexte du sprint)

**Ne pas supprimer :**
- Exports réexportés ou utilisés par des fichiers hors `src/` (Edge Functions, tests, etc.)
- Code conditionnel sur des feature flags (vérifier la valeur avant)
- `console.error` dans les blocs `catch` : ils sont utiles en production

### B — Duplications

- Identifier les blocs `>= 8 lignes` identiques ou quasi-identiques dans plusieurs fichiers.
- Extraire en util partagé dans `src/lib/` ou `src/components/shared/` seulement si cela réduit les lignes totales d'au moins 30 %.
- Ne pas créer d'abstraction prématurée : 2 occurrences similaires ne justifient pas toujours une extraction.

### C — Types `any` et casts contournés

- Remplacer `any` par le type Supabase officiel (`Database["public"]["Tables"]["xxx"]["Row"]`), un type `unknown` + narrowing, ou un type local précis.
- Supprimer les `as unknown as T` en cascade sauf preuve qu'aucun autre chemin n'est possible.
- Ne jamais ajouter `// @ts-ignore` ou `// @ts-expect-error` sans commentaire expliquant pourquoi.

### D — Texte UI (formulations génériques ou robotiques)

Travaille en synergie avec `/humanizer` et `/impeccable` :

**Remplacer :**
- "Chargement en cours..." → "Un instant…"
- "Une erreur s'est produite" → message contextuel précis
- "Succès !" → message décrivant ce qui s'est passé
- "Données non disponibles" → message d'état utile
- Boutons génériques "Envoyer", "Valider", "OK" → libellés orientés action ("Soumettre le brief", "Confirmer le paiement", etc.)
- Placeholders vides ou trop courts dans les inputs

**Ne jamais toucher :**
- Textes dans les routes légales (voir liste ci-dessus)
- Textes dans les emails transactionnels (`src/lib/email/`, `supabase/functions/send-*`)
- Labels d'accessibilité (`aria-label`, `title`) sans vérifier l'impact

---

## Processus d'exécution

### Étape 1 — Inventaire (sous-agent fork recommandé)

```bash
# Code mort potentiel
grep -rn "console\.log" src/ --include="*.ts" --include="*.tsx" | grep -v "__tests__" | grep -v "\.test\."

# Imports suspects
npx ts-prune --error 2>&1 | head -50

# Types any
grep -rn ": any" src/ --include="*.ts" --include="*.tsx" | grep -v "__tests__" | wc -l
```

### Étape 2 — Nettoyage par lot

Traiter les fichiers du plus chargé au moins chargé (trier par taille / nombre d'occurrences).
Maximum **5 fichiers par lot** pour garder le contexte propre.

### Étape 3 — Vérification obligatoire

```bash
npx tsc --noEmit   # 0 erreur
npm test           # 0 régression
```

### Étape 4 — Commit et PR

Branche : `claude/unslop-<date>-lbpihv`
Message de commit : `refactor(unslop): remove dead code and clean types in src/`

---

## Ce que `unslop` ne fait PAS

- Refactoring architectural (déplacer des dossiers, changer l'organisation des routes).
- Modification du schéma DB ou des migrations.
- Changement de logique métier.
- Remplacement de librairies.
- Nettoyage des Edge Functions (scope limité à `src/`).
- Modification des fichiers auto-générés (`routeTree.gen.ts`, `types.ts`).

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
