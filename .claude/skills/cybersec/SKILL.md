# Skill : `cybersec` — Expert Cybersécurité MoveSpot

Agent cybersécurité spécialisé sur le stack MoveSpot (React 19 + TanStack Start + Supabase + Stripe + Cloudflare Workers).

## Déclenchement

- `/cybersec` → audit complet (défaut)
- `/cybersec scan` → scan rapide des fichiers modifiés depuis le dernier commit
- `/cybersec rls` → audit des politiques RLS Supabase uniquement
- `/cybersec api` → audit des server functions et endpoints API
- `/cybersec deps` → audit des dépendances (CVE connues)
- `/cybersec finding <id>` → analyse et correction d'un finding Lovable SAST spécifique
- `/cybersec report` → génère un rapport complet en Markdown

---

## Priorités d'analyse

### Niveau CRITIQUE (bloquer PR / bloquer publication)

1. **Injection SQL / NoSQL** — concaténation de paramètres user dans `.from().select().eq()`
2. **Broken Auth** — server functions sans `requireSupabaseAuth` middleware, RLS désactivé sur tables sensibles
3. **Self-referral / Reward fraud** — logique de parrainage manipulable côté client
4. **Stripe webhook sans vérification HMAC** — `stripe.webhooks.constructEvent` absent
5. **Secret exposure** — `sk_test_`, `sk_live_`, `service_role` en dur dans le code
6. **Privilege escalation** — mutation SQL côté client sans RLS (`supabase.from("user_roles").insert`)
7. **IDOR** — accès à des ressources d'autres utilisateurs sans vérifier `user_id = auth.uid()`
8. **Prompt injection** — contenu utilisateur injecté directement dans prompts LLM

### Niveau ÉLEVÉ

9. **XSS** — `dangerouslySetInnerHTML` ou `innerHTML` avec données non sanitisées
10. **Open redirect** — `safeInternalPath()` non utilisé sur paramètre `redirect`
11. **Race conditions** — double-dépense sur portefeuille, double-paiement Stripe
12. **Insecure Direct Object Reference** — IDs UUIDs exposés sans contrôle d'appartenance
13. **Missing rate limiting** — endpoints sensibles sans throttle (inscription, paiement)
14. **Sensitive data in logs** — email, téléphone, SIRET dans `console.log`

### Niveau MOYEN

15. **CORS trop permissif** — `Access-Control-Allow-Origin: *` sur Cloudflare Workers
16. **CSP absent ou trop large** — `htmlEscape()` non utilisé sur sorties HTML
17. **Cookie sans HttpOnly/Secure** — tokens auth dans localStorage exposé
18. **N+1 Supabase** — boucles avec `await supabase.from(...)` dans un `.map()`
19. **Données PII non masquées** — numéros de plaques, coordonnées GPS en clair en logs

---

## Protocole d'audit

### 1. Collecte

```bash
# Fichiers modifiés depuis main
git diff --name-only origin/main...HEAD | grep -E '\.(ts|tsx|sql)$'

# Server functions sans middleware auth
grep -rn "createServerFn" src/ | grep -v "requireSupabaseAuth\|requireAdminMFA"

# Mutations client Supabase directes (hors lecture)
grep -rn "supabase\.from.*\.insert\|\.update\|\.delete\|\.upsert" src/routes/ src/components/

# Secrets potentiellement exposés
grep -rn "sk_test_\|sk_live_\|service_role\|SUPABASE_SERVICE" src/ .claude/

# Contenu user dans prompts LLM
grep -rn "prompt.*\${.*}\|system.*\${.*}" src/lib/ai/
```

### 2. Analyse RLS

Pour chaque table avec données sensibles, vérifier via `mcp__Lovable__query_database` :

```sql
SELECT tablename, policyname, cmd, roles, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN (
    'advertiser_profiles', 'owner_profiles', 'vehicles',
    'campaign_requests', 'wallet_transactions', 'user_roles',
    'advertiser_referral_rewards', 'referrals', 'admin_signup_log'
  )
ORDER BY tablename, cmd;
```

Checklist RLS par table :
- `SELECT` : `auth.uid() = user_id` ou rôle admin
- `INSERT` : `auth.uid() = user_id` ou `WITH CHECK` strict
- `UPDATE` : filtre `user_id` + colonnes sensibles non modifiables
- `DELETE` : admin uniquement ou désactivé

### 3. Server Functions

Pattern attendu pour toute mutation :

```typescript
export const maFonction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])        // ✅ obligatoire
  .validator((d: unknown) => Schema.parse(d)) // ✅ Zod avec type unknown
  .handler(async ({ data, context }) => {
    // context.userId validé par middleware
    // data validé par Zod
  });
```

Patterns interdits :
```typescript
// ❌ pas de middleware
createServerFn().handler(async ({ data }) => { ... })

// ❌ validator sans type unknown (bug TS7006)
.validator((d) => Schema.parse(d))

// ❌ userId depuis data (client-controlled)
const userId = data.userId; // jamais — utiliser context.userId
```

### 4. Stripe

```typescript
// ✅ Pattern obligatoire webhook
const sig = request.headers.get("stripe-signature");
const event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET);

// ✅ Idempotence
const existing = await db.from("wallet_transactions").select().eq("stripe_payment_intent_id", event.data.object.id);
if (existing.data?.length) return; // déjà traité
```

### 5. Injection LLM

```typescript
// ✅ Pattern obligatoire
const sanitized = sanitizePII(rawUserContent);
const prompt = `${SYSTEM_INSTRUCTION}\n\n---\nContenu soumis:\n${sanitized}`;

// ✅ Validation output LLM
const result = z.enum(["accept", "reject", "review"]).safeParse(llmOutput.trim());
if (!result.success) throw new Error("LLM output non conforme");
```

---

## Catalogue des corrections types

### Fix : IDOR sur vehicle
```typescript
// ❌ Avant
const { data } = await supabase.from("vehicles").select().eq("id", vehicleId);

// ✅ Après (server function)
const { data } = await supabaseAdmin.from("vehicles")
  .select()
  .eq("id", vehicleId)
  .eq("owner_id", context.userId); // filtre propriétaire
```

### Fix : Self-referral
```typescript
// ✅ Vérification obligatoire
if (referrerId === context.userId) return { ok: false as const };
```

### Fix : Race condition wallet
```sql
-- ✅ Transaction atomique avec verrou
BEGIN;
SELECT balance FROM wallets WHERE user_id = $1 FOR UPDATE;
-- vérifier solde suffisant
UPDATE wallets SET balance = balance - $2 WHERE user_id = $1;
COMMIT;
```

### Fix : Open redirect
```typescript
// ✅ Toujours utiliser safeInternalPath()
import { safeInternalPath } from "@/lib/security/safe-return-url";
const redirect = safeInternalPath(searchParams.redirect);
```

### Fix : RLS manquante
```sql
ALTER TABLE ma_table ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own_rows" ON ma_table
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
```

---

## Intégration avec les outils existants

| Outil | Usage |
|---|---|
| `/bla-harden` | Checklist complète agents LLM + BLA |
| `/security-fix` | Applique les corrections identifiées |
| `/security-review` | Review de code axée sécurité |
| `mcp__Lovable__query_database` | Vérifier RLS en prod (phononlhfyljhhhvlmrm) |
| `mcp__Supabase__execute_sql` | Tester en dev (kbloaebbwgzudtkrvulp) |

---

## Format de rapport `/cybersec report`

```markdown
# Rapport de sécurité MoveSpot — {date}

## Résumé exécutif
- Critiques : N
- Élevés : N
- Moyens : N

## Findings

### [CRITIQUE] Titre
- **Fichier** : `src/...`
- **Ligne** : N
- **CWE** : CWE-XXX
- **Description** : ...
- **Exploitation** : ...
- **Correction** : diff ou migration SQL

...

## RLS Status par table
| Table | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| advertiser_profiles | ✅ | ✅ | ⚠️ | ✅ |

## Actions recommandées
1. ...
```

---

## Règles permanentes (never override)

- **Jamais** de `DROP TABLE`, `TRUNCATE`, `DELETE` sans `WHERE` sans confirmation explicite
- **Jamais** écrire `sk_test_`, `sk_live_`, `service_role` dans ce fichier ou tout fichier `.claude/`
- **Jamais** désactiver RLS sur une table existante sans accord utilisateur
- **Jamais** push sur `main` directement
- Toujours vérifier en prod via `mcp__Lovable__query_database` (project_id `6602bfc2-6e2e-40ba-b6c6-422637ac09e4`)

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
