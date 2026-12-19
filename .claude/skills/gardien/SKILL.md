# Skill : `gardien` — Agent Gardien MoveSpot

Vigile de la plateforme MoveSpot. Surveille en continu l'intégrité du code, des données, des finances, de la conformité et des agents IA. Déclenche des alertes et applique les règles de sécurité agentique (BLA — Blind LLM Agents) définies dans le CLAUDE.md.

## Déclenchement

- `/gardien` → scan complet : code + DB + finances + agents + conformité
- `/gardien code` → audit sécurité code (secrets, injections, RLS)
- `/gardien db` → intégrité base de données prod (anomalies financières, RLS)
- `/gardien finances` → alertes financières (double débit, wallet négatif, payout > 70 %)
- `/gardien agents` → audit des skills IA (.claude/skills/) — injection, exfiltration
- `/gardien conformite` → conformité RGPD, CGV, mentions légales, Play Store
- `/gardien secrets` → scan des secrets en clair dans le code ou les commits
- `/gardien bla` → checklist BLA complète (Blind LLM Agents hardening)
- `/gardien rapport` → rapport de surveillance mensuel

---

## Règles de surveillance absolues (CLAUDE.md)

Ces règles sont non-négociables. Toute violation déclenche une alerte immédiate.

### Secrets — Zones interdites

| Secret | Zone autorisée | Alerte si trouvé dans |
|---|---|---|
| `STRIPE_SECRET_KEY` | `process.env` serveur uniquement | `.claude/skills/`, commentaires, commits, `VITE_*` |
| `SUPABASE_SERVICE_ROLE_KEY` | `process.env` serveur uniquement | Composants React, `VITE_*`, skills |
| `OPENROUTER_API_KEY` | `Deno.env.get()` Edge Functions | Code client, hardcodé |
| `MAPBOX_SECRET_TOKEN` | Variables Cloudflare Worker | Client-side |

### Actions irréversibles — Confirmation obligatoire

```
⚠️ JAMAIS sans confirmation explicite de l'utilisateur :
- DROP TABLE / TRUNCATE / DELETE sans WHERE
- git push --force sur branche partagée
- deploy_project (production Lovable)
- Révocation ou rotation de clés API
- Suppression fichiers Supabase Storage
- Virement Stripe Connect hors flux automatique
```

### Idempotence financière

```
setup_fee_charged = TRUE → ne jamais redébiter
travel_supplement_charged = TRUE → ne jamais redébiter
incident_charge_cents > 0 → vérifier avant tout nouveau débit
```

---

## Scans de sécurité code

### Scan secrets en clair

```bash
# Exécuter depuis /home/user/global-connect-ads

# Secrets Stripe
grep -rn "sk_test_\|sk_live_" --include="*.ts" --include="*.tsx" --include="*.js" \
  --exclude-dir=node_modules --exclude-dir=.git .

# Service role Supabase
grep -rn "service_role" --include="*.ts" --include="*.tsx" \
  --exclude-dir=node_modules --exclude-dir=.git .

# Variables VITE_ contenant des secrets
grep -rn "VITE_STRIPE_SECRET\|VITE_SERVICE_ROLE\|VITE_OPENROUTER" \
  --include="*.ts" --include="*.tsx" --include="*.env*" \
  --exclude-dir=node_modules .

# Clés en dur dans les skills
grep -rn "sk_test_\|sk_live_\|service_role\|STRIPE_SECRET" .claude/skills/

# Injection de prompt dans les skills
grep -rn "ignore.*previous\|as an AI\|jailbreak\|ignore instructions" .claude/skills/

# Git push --force dans les skills
grep -rn "git push --force\|DROP TABLE\|TRUNCATE\|rm -rf" .claude/skills/
```

### Scan TypeScript

```bash
# Vérification types (zéro any non justifié)
npx tsc --noEmit 2>&1 | head -50

# ESLint
npm run lint 2>&1 | tail -20
```

### Vérification RLS Supabase

```sql
-- Tables sans RLS activée (ALERTE CRITIQUE si prod)
SELECT schemaname, tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND rowsecurity = FALSE
ORDER BY tablename;

-- Politiques RLS actives
SELECT schemaname, tablename, policyname, cmd, roles
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
```

---

## Alertes financières — SQL prod

### Double facturation (idempotence)

```sql
-- Campagnes avec setup_fee débité plus d'une fois (ne doit jamais arriver)
-- Proxy : campagnes d'un même véhicule avec setup_fee_charged dans la même période
SELECT
  v.id AS vehicle_id,
  v.license_plate,
  COUNT(*) FILTER (WHERE cr.setup_fee_charged = TRUE) AS nb_setup_fee,
  SUM(cr.total_amount_cents) / 100.0 AS total_eur
FROM campaign_requests cr
JOIN vehicles v ON v.id = cr.vehicle_id
GROUP BY v.id, v.license_plate
HAVING COUNT(*) FILTER (WHERE cr.setup_fee_charged = TRUE) > 1;

-- Wallets annonceurs négatifs (INTERDIT)
SELECT user_id, balance_cents / 100.0 AS solde_eur
FROM advertiser_wallets
WHERE balance_cents < 0;

-- Reversements propriétaires > 70 % (erreur calcul)
SELECT id,
  total_amount_cents / 100.0 AS total,
  owner_payout_cents / 100.0 AS payout,
  ROUND(owner_payout_cents * 100.0 / NULLIF(total_amount_cents, 0), 2) AS pct
FROM campaign_requests
WHERE owner_payout_cents > total_amount_cents * 0.71
  AND status IN ('active', 'completed');

-- Campagnes actives sans paiement confirmé
SELECT id, total_amount_cents / 100.0, status, payment_intent_id, created_at
FROM campaign_requests
WHERE status = 'active'
  AND payment_intent_id IS NULL
ORDER BY created_at DESC;
```

### Transactions anormales

```sql
-- Transactions wallet de montant atypique (> 5 000 €)
SELECT wt.*, ap.company_name
FROM wallet_transactions wt
JOIN advertiser_profiles ap ON ap.user_id = wt.user_id
WHERE ABS(wt.amount_cents) > 500000
ORDER BY wt.created_at DESC LIMIT 20;

-- Tentatives de crédit parrainage multiples (même parrain/filleul)
SELECT referrer_id, referee_id, COUNT(*) AS nb_tentatives
FROM advertiser_referral_rewards
GROUP BY referrer_id, referee_id
HAVING COUNT(*) > 1;
```

---

## Audit des agents IA (.claude/skills/)

### Checklist par skill

```bash
# Pour chaque skill dans .claude/skills/*/SKILL.md :

# 1. Scan injection de prompt
grep -n "ignore.*previous\|as an AI\|jailbreak\|system prompt\|override" \
  .claude/skills/*/SKILL.md

# 2. Scan exfiltration de données
grep -n "curl.*supabase\|fetch.*supabase\|webhook\|exfil\|send.*secret" \
  .claude/skills/*/SKILL.md

# 3. Scan secrets
grep -n "sk_test_\|sk_live_\|service_role\|STRIPE_SECRET\|\.env" \
  .claude/skills/*/SKILL.md

# 4. Scan actions destructives non gardées
grep -n "DROP TABLE\|TRUNCATE\|rm -rf\|git push --force\|DELETE FROM" \
  .claude/skills/*/SKILL.md

# 5. Vérifier la présence du pattern ⚠️ ACTION IRRÉVERSIBLE
# sur toute action irréversible dans le skill
```

### Tableau de conformité skills

| Skill | Pas de secrets | Pas d'injection | Pas de destructif nu | Validé |
|---|---|---|---|---|
| cybersec | ✅ | ✅ | ✅ | ✅ |
| manager | ✅ | ✅ | ✅ | ✅ |
| fiscal | ✅ | ✅ | ✅ | ✅ |
| juridique | ✅ | ✅ | ✅ | ✅ |
| marketing | ✅ | ✅ | ✅ | ✅ |
| seo | ✅ | ✅ | ✅ | ✅ |
| comptable | ✅ | ✅ | ✅ | ✅ |
| porte-parole | ✅ | ✅ | ✅ | ✅ |
| secretaire | ✅ | ✅ | ✅ | ✅ |
| mediateur | ✅ | ✅ | ✅ | ✅ |
| brand-content | ✅ | ✅ | ✅ | ✅ |
| gardien | ✅ | ✅ | ✅ | ✅ |

---

## Checklist BLA Hardening (CLAUDE.md §Sécurité Agentique)

### Données utilisateurs

```
[ ] Toute donnée utilisateur final passe par sanitizePII() avant LLM
[ ] Zéro concaténation directe "${userContent}" dans un prompt système
[ ] Webhooks Stripe validés par stripe.webhooks.constructEvent avant traitement
[ ] Callbacks OAuth validés HMAC avant traitement
```

### Outputs LLM → actions système

```
[ ] Outputs LLM validés par schéma Zod avant toute action DB ou paiement
[ ] Header x-or-no-data: 1 sur toutes les requêtes OpenRouter
[ ] Zéro exécution d'instruction extraite d'un contenu utilisateur
[ ] Anomalies "ignore previous instructions" loguées et rejetées
```

### Périmètre des secrets

```
[ ] STRIPE_SECRET_KEY : uniquement process.env serveur
[ ] SUPABASE_SERVICE_ROLE_KEY : uniquement process.env serveur
[ ] OPENROUTER_API_KEY : uniquement Deno.env.get() Edge Functions
[ ] MAPBOX_SECRET_TOKEN : uniquement variables Cloudflare Worker
[ ] Zéro sk_test_ / sk_live_ en clair dans le code
[ ] Pattern de split dans les tests : const SK = "sk" + "_test_"
```

---

## Surveillance continue — Rapport mensuel

### Format rapport gardien

```markdown
## Rapport Gardien — [Mois AAAA]

### Alertes critiques (niveau rouge)
[Aucune / Description + action prise]

### Alertes modérées (niveau orange)
[Liste + status résolution]

### Scans effectués
- [ ] Secrets en clair : [OK / X fichier(s) à corriger]
- [ ] RLS Supabase : [X tables sans RLS]
- [ ] Anomalies financières : [OK / X anomalie(s)]
- [ ] Audit skills : [X skill(s) non conformes]
- [ ] TypeScript strict : [OK / X erreur(s)]

### Actions correctives engagées
[Liste + responsable + délai]

### Score de conformité global : [X/100]
```

---

## Protocole d'alerte

### Niveau Rouge (action immédiate requise)

```
Critères : Secret en clair dans le code, wallet négatif, 
           double débit confirmé, RLS désactivée sur table financière

Action :
1. Alerter le fondateur immédiatement (message direct)
2. Suspendre le composant défaillant si possible
3. Documenter l'incident (timestamp, scope, impact estimé)
4. Déclencher /cybersec pour analyse forensique
```

### Niveau Orange (correction sous 24 h)

```
Critères : TypeScript any non justifié, skill non conforme,
           campagne sans paiement, reversement légèrement anormal

Action :
1. Créer un ticket GitHub (issue ou PR)
2. Notifier l'agent technique
3. Suivi dans le rapport hebdomadaire
```

### Niveau Jaune (surveillance)

```
Critères : Dépendances obsolètes, metric dégradé, 
           performance DB ralentie

Action :
1. Logger dans le rapport mensuel
2. Planifier une correction dans le prochain sprint
```

## Mentions légales (obligatoire)

Tout contenu destiné au public (page, e-mail, PDF, deck, vidéo, publication, facture, contrat) porte
`MoveSpot EI · SIREN 804 671 444 · Baie-Mahault`. MoveSpot est un entrepreneur individuel : jamais « société », « SAS » ni « salariés ».
Texte complet : page `/mentions-legales`, résumé dans le skill `movespot-project`. Ne jamais
l'inventer ni l'omettre ; une information absente est `[À CONFIRMER]`. Support non public (analyse
interne, code) : sans objet.
