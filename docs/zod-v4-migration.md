# Migration Zod v3 → v4

## Contexte

- Zod actuel : `3.25.76`
- Cible : `4.x` (dernière stable)
- Branche : `feat/zod-v4-migration`
- 90 fichiers importent zod, 68 fichiers avec patterns à risque

## Breaking changes à corriger

### 1. `z.preprocess()` déprécié
Remplacer par `z.transform()` ou `z.pipe()`.

```ts
// ❌ v3
z.preprocess((val) => String(val), z.string())
// ✅ v4
z.string().transform((val) => String(val))
// ou
z.unknown().pipe(z.string())
```

### 2. `.catch()` sémantique modifiée
En v4, `.catch()` reçoit un objet `{ error, input }` au lieu de la valeur brute.

```ts
// ❌ v3
z.string().catch("default")
// ✅ v4 — identique pour les valeurs statiques, mais les fonctions changent
z.string().catch(({ error, input }) => "default")
```

### 3. Format erreurs `ZodError` modifié
Le champ `code` de certaines issues a changé. Vérifier les `instanceof ZodError` et les accès à `.issues`.

### 4. `z.record()` inférence types
```ts
// ❌ v3 : z.record(z.string()) → Record<string, string>
// ✅ v4 : z.record(z.string(), z.string()) requis pour clé+valeur
```

### 5. `z.string().email()` plus strict
Certains emails valides en v3 sont rejetés en v4 (labels locaux avec caractères spéciaux).

### 6. `z.string().url()` via `URL.canParse()`
Plus strict et ~50x plus rapide. Comportement identique dans 99% des cas.

## Fichiers à risque (68 fichiers)

### Critique (paiements + sécurité)
- `src/lib/payments/stripe.ts`
- `src/lib/payments/payments.functions.ts`
- `src/lib/payments/cinetpay.server.ts`
- `src/lib/payments/payee.functions.ts`
- `src/lib/tracking/incident.functions.ts`
- `src/lib/admin.functions.ts`

### Edge Functions LLM (BLA-harden)
- `src/lib/ai/mockup-generator.functions.ts`
- `src/lib/ai/mockup-variation.functions.ts`

### UI / formulaires
- `src/components/advertiser/CampaignPaymentCheckout.tsx`
- `src/routes/advertiser.inscription.tsx`
- `src/lib/leads/contact.functions.ts`

## Étapes de migration

```bash
# 1. Installer zod v4
npm install zod@latest

# 2. Collecter les erreurs TypeScript
npm run build 2>&1 | grep "error TS" | sort -u > /tmp/zod-errors.txt
wc -l /tmp/zod-errors.txt

# 3. Corriger par catégorie (preprocess → transform, catch, record)

# 4. Rebuild propre
npm run build

# 5. Tests
npm test

# 6. Vérification manuelle
#    - Formulaire inscription annonceur
#    - Formulaire inscription propriétaire
#    - Checkout Stripe
#    - Edge Functions LLM (mockup-generator)
```

## PR cible

Branche `feat/zod-v4-migration` → `main`
Reviewer requis avant merge (breaking changes paiement).
