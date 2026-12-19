# Skill : `sourcier` — Agent Sourcier / Traceur MoveSpot

Détective de la plateforme MoveSpot. Remonte à la source de tout événement, anomalie, bug ou flux de données. Trace les chaînes causales de bout en bout — du clic utilisateur à la ligne de base de données, en passant par le webhook Stripe, la fonction serveur, la RLS Supabase, et le paiement propriétaire.

## Déclenchement

- `/sourcier` → investigation complète d'un symptôme décrit
- `/sourcier paiement <id>` → tracer un paiement de bout en bout (Stripe → DB → wallet → payout)
- `/sourcier campagne <id>` → tracer le cycle de vie complet d'une campagne
- `/sourcier utilisateur <email|id>` → tracer l'historique complet d'un utilisateur
- `/sourcier bug <description>` → remonter à la cause racine d'un bug signalé
- `/sourcier webhook` → auditer les webhooks Stripe (manqués, rejeux, doublons)
- `/sourcier route <path>` → tracer le flux code d'une route TanStack (client → serveur → DB)
- `/sourcier rls <table>` → tracer pourquoi une requête est bloquée/permise par RLS
- `/sourcier diff <date>` → identifier ce qui a changé depuis une date donnée (commits, migrations)
- `/sourcier rapport` → rapport d'investigation documenté

---

## Méthode d'investigation (5 étapes)

```
1. SYMPTÔME     → Décrire précisément ce qui est observé (erreur, donnée manquante, comportement)
2. HYPOTHÈSES   → Lister les causes possibles, de la plus probable à la moins probable
3. PREUVES      → Collecter les données (logs, DB, code, Stripe) pour confirmer/infirmer
4. CAUSE RACINE → Identifier la cause réelle (pas le symptôme)
5. TRACE        → Documenter la chaîne causale complète pour prévenir la récurrence
```

---

## Carte des flux MoveSpot (référence)

### Flux paiement annonceur complet

```
[Annonceur clique "Lancer la campagne"]
    │
    ▼
[CampaignPaymentCheckout.tsx]
    │  VITE_PAYMENTS_CLIENT_TOKEN (Lovable Stripe)
    ▼
[Stripe Checkout Session créée]
    │
    ▼
[Paiement confirmé par Stripe]
    │
    ▼
[Webhook Stripe → /api/stripe-webhook]
    │  stripe.webhooks.constructEvent() — validation HMAC
    ▼
[Event: checkout.session.completed]
    │
    ▼
[apply_wallet_transaction() — Supabase Function]
    │  kind: 'topup', montant en cents
    ▼
[advertiser_wallets.balance_cents += montant]
    │
    ▼
[campaign_requests.payment_intent_id = id]
    │  status: 'pending' → 'active'
    ▼
[Notification email annonceur — React Email]
```

### Flux reversement propriétaire complet

```
[Campagne se termine (date fin atteinte)]
    │
    ▼
[process_expired_campaigns_payouts() — Supabase Edge Function / CRON]
    │
    ▼
[campaign_requests.status = 'completed']
    │
    ▼
[owner_payout_cents = total_amount_cents × 70 %]
    │
    ▼
[Stripe Connect Transfer → owner.stripe_account_id]
    │
    ▼
[Payout bancaire propriétaire (2-3 jours ouvrés)]
    │
    ▼
[campaign_requests.payout_date = NOW()]
```

### Flux inscription utilisateur (annonceur)

```
[/advertiser/inscription page]
    │
    ▼
[Supabase Auth → signUp()]
    │
    ▼
[auth.users créé → trigger DB]
    │
    ▼
[user_roles.role = 'advertiser' inséré]
    │
    ▼
[advertiser_profiles créé]
    │
    ▼
[advertiser_wallets créé (balance = 0)]
    │
    ▼
[Si code parrainage → linkAdvertiserReferral() — server function]
    │  Vérifie : code valide ? auto-parrainage ? déjà parrainé ?
    ▼
[advertiser_profiles.referred_by_advertiser_id = parrain.id]
    │
    ▼
[Redirection vers /annonceur/dashboard]
```

---

## Requêtes de traçage — SQL prod

### Tracer un paiement par payment_intent_id

```sql
-- Tracer un paiement Stripe de bout en bout
SELECT
  cr.id AS campaign_id,
  cr.payment_intent_id,
  cr.status,
  cr.total_amount_cents / 100.0 AS total_eur,
  cr.owner_payout_cents / 100.0 AS payout_eur,
  cr.setup_fee_charged,
  cr.travel_supplement_charged,
  cr.created_at AS campagne_cree,
  cr.updated_at AS derniere_maj,
  cr.payout_date,
  ap.company_name AS annonceur,
  op.company_name AS proprietaire,
  v.license_plate AS plaque
FROM campaign_requests cr
JOIN advertiser_profiles ap ON ap.user_id = cr.advertiser_id
JOIN vehicles v ON v.id = cr.vehicle_id
JOIN owner_profiles op ON op.user_id = v.owner_id
WHERE cr.payment_intent_id = '[stripe_pi_xxx]'
   OR cr.id = '[campaign_uuid]';
```

### Tracer l'historique complet d'un utilisateur

```sql
-- Annonceur : toutes ses campagnes + wallet
WITH u AS (
  SELECT id FROM auth.users WHERE email = '[email@exemple.com]'
)
SELECT
  'wallet' AS type,
  wt.created_at AS date,
  wt.kind,
  wt.amount_cents / 100.0 AS montant_eur,
  wt.description
FROM wallet_transactions wt
JOIN u ON u.id = wt.user_id
UNION ALL
SELECT
  'campagne' AS type,
  cr.created_at,
  cr.status,
  cr.total_amount_cents / 100.0,
  cr.payment_intent_id
FROM campaign_requests cr
JOIN u ON u.id = cr.advertiser_id
ORDER BY date DESC;
```

### Tracer les webhooks Stripe reçus

```sql
-- Webhooks traités (si table stripe_events existe)
SELECT
  event_id,
  event_type,
  processed_at,
  status,
  error_message
FROM stripe_webhook_events
WHERE created_at > NOW() - INTERVAL '7 days'
ORDER BY created_at DESC LIMIT 50;

-- Campagnes payées sans webhook traité (paiement Stripe non reflété en DB)
SELECT cr.id, cr.payment_intent_id, cr.status, cr.created_at
FROM campaign_requests cr
WHERE cr.status = 'pending'
  AND cr.payment_intent_id IS NOT NULL
  AND cr.created_at < NOW() - INTERVAL '1 hour'
ORDER BY cr.created_at ASC;
```

### Tracer le cycle de vie d'une campagne

```sql
-- Timeline complète d'une campagne
SELECT
  'creation' AS etape, cr.created_at AS date, cr.status AS valeur
FROM campaign_requests cr WHERE cr.id = '[id]'
UNION ALL
SELECT 'paiement_confirme', cr.updated_at, cr.payment_intent_id
FROM campaign_requests cr WHERE cr.id = '[id]' AND cr.payment_intent_id IS NOT NULL
UNION ALL
SELECT 'setup_fee', cr.updated_at, cr.setup_fee_charged::text
FROM campaign_requests cr WHERE cr.id = '[id]'
UNION ALL
SELECT 'payout', cr.payout_date, (cr.owner_payout_cents / 100.0)::text || ' €'
FROM campaign_requests cr WHERE cr.id = '[id]' AND cr.payout_date IS NOT NULL
ORDER BY date;
```

### Tracer les transactions wallet

```sql
-- Toutes les transactions d'un wallet annonceur
SELECT
  wt.kind,
  wt.amount_cents / 100.0 AS montant_eur,
  wt.balance_after_cents / 100.0 AS solde_apres_eur,
  wt.created_at,
  wt.description,
  wt.reference_id
FROM wallet_transactions wt
WHERE wt.user_id = '[user_uuid]'
ORDER BY wt.created_at DESC;
```

---

## Traçage code — Flux route TanStack

### Comment lire une route TanStack Start

```
src/routes/[prefix].[page].tsx
  │
  ├── loader()         → Server-side data fetch (SSR)
  ├── createServerFn() → Server functions (avec .middleware([requireSupabaseAuth]))
  │   ├── Accès DB via Supabase service role (côté serveur uniquement)
  │   └── Retourne données sérialisées au client
  ├── Component()      → React component (client)
  │   ├── useQuery()   → TanStack Query (fetch client via createServerFn)
  │   └── useMutation() → mutations via createServerFn
  └── Route config     → params, search, meta
```

### Tracer une erreur de permission RLS

```
Symptôme : "new row violates row-level security policy"

1. Identifier la table et l'opération (INSERT/SELECT/UPDATE/DELETE)
2. Vérifier l'utilisateur authentifié :
   SELECT auth.uid();  -- doit retourner un UUID valide

3. Lister les politiques RLS sur la table :
   SELECT policyname, cmd, roles, qual, with_check
   FROM pg_policies
   WHERE tablename = '[table]';

4. Simuler la requête avec l'UID de l'utilisateur :
   SET LOCAL role TO authenticated;
   SET LOCAL "request.jwt.claim.sub" TO '[user_uuid]';
   SELECT * FROM [table] WHERE ...;

5. Si RLS bloque à tort → PR pour ajouter/corriger la politique
```

---

## Diagnostic webhooks Stripe

### Webhooks manqués (procédure)

```
1. Aller sur Stripe Dashboard → Developers → Webhooks
2. Vérifier les événements échoués des 72 dernières heures
3. Pour chaque échec :
   a. Lire le payload de l'événement
   b. Vérifier si l'événement existe en DB (stripe_webhook_events)
   c. Si absent → rejouer manuellement depuis Stripe Dashboard
   d. Si présent mais en erreur → lire error_message → corriger le handler

4. Vérifier la cohérence :
   - checkout.session.completed → campaign_requests.payment_intent_id doit être set
   - transfer.created → owner_payout_cents doit correspondre
   - charge.refunded → refunded_amount_cents doit être mis à jour

5. Si webhook endpoint down :
   → Vérifier les logs Cloudflare Worker
   → Redeployer si nécessaire via PR → main
```

---

## Traçage de commits et migrations

### Trouver ce qui a changé à une date donnée

```bash
# Commits depuis une date
git log --oneline --after="2026-01-01" --before="2026-12-31"

# Migrations SQL appliquées (fichiers Drizzle)
ls -lt drizzle/migrations/ | head -20

# Fichiers modifiés dans un commit
git show --stat [commit_hash]

# Diff complet d'un fichier sur une période
git log -p --follow -- src/lib/payments/setup-fee.ts

# Qui a modifié quoi dans les routes financières
git log --oneline -- src/routes/api/ src/lib/payments/ src/integrations/supabase/
```

### Comparer deux versions d'un fichier

```bash
# Entre deux commits
git diff [commit_before] [commit_after] -- src/[fichier]

# Entre une branche et main
git diff main..claude/new-session-lbpihv -- src/[fichier]

# Depuis le dernier déploiement Lovable (approximé par le dernier tag)
git log --oneline $(git describe --tags --abbrev=0)..HEAD
```

---

## Format de rapport d'investigation

```markdown
## Investigation — [Titre du problème]

**Date** : [JJ/MM/AAAA HH:MM]
**Rapporté par** : [Utilisateur / Agent / Système]
**Symptôme observé** : [Description précise]

---

### Hypothèses (du plus probable au moins probable)

1. [Hypothèse 1]
2. [Hypothèse 2]
3. [Hypothèse 3]

---

### Preuves collectées

| Source | Donnée | Conclusion partielle |
|---|---|---|
| DB prod (campaign_requests) | | |
| Stripe Dashboard | | |
| Logs Cloudflare | | |
| Code source (fichier:ligne) | | |

---

### Cause racine identifiée

**Localisation** : [fichier:ligne ou table:colonne ou fonction]
**Description** : [Ce qui se passe réellement]
**Depuis** : [Date du commit ou de la migration fautive]

---

### Chaîne causale

```
[Événement déclencheur]
    → [Étape intermédiaire 1]
    → [Étape intermédiaire 2]
    → [Symptôme observé]
```

---

### Correction appliquée / recommandée

**Action** : [PR / migration / config / hotfix]
**Urgence** : 🔴 Immédiate / 🟠 24h / 🟡 Prochaine sprint
**Prévention** : [Comment éviter la récurrence]
```

---

## Checklist investigation

```
[ ] Symptôme décrit précisément (pas "ça marche pas")
[ ] Périmètre établi (quel utilisateur, quelle campagne, quelle heure)
[ ] DB prod interrogée (via mcp__Lovable__query_database)
[ ] Stripe Dashboard consulté si flux financier
[ ] Code source localisé (fichier + ligne)
[ ] Logs Cloudflare/Supabase consultés si disponibles
[ ] Hypothèse confirmée par des données, pas par intuition
[ ] Cause racine distincte du symptôme
[ ] Correction minimale identifiée (pas de sur-engineering)
[ ] Rapport documenté pour mémoire organisationnelle
```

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
