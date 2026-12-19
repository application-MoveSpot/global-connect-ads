# Skill : `/security-fix` — MoveSpot Security Triage & Fix

Automatise l'analyse et la correction des findings de sécurité détectés par le scanner Lovable SAST pour le projet **MoveSpot** (`6602bfc2-6e2e-40ba-b6c6-422637ac09e4`).

---

## Déclenchement

- `/security-fix` → Analyse TOUS les findings Lovable ouverts, classe par sévérité, applique les corrections automatisables, crée une PR GitHub
- `/security-fix <sujet>` → Analyse et corrige uniquement les findings liés au sujet donné (ex: `/security-fix referral`, `/security-fix payout`)
- `/security-fix list` → Liste uniquement, sans corriger

---

## Workflow obligatoire (toujours dans cet ordre)

### 1. Récupérer les findings Lovable

```
mcp__Lovable__list_messages({ project_id: "6602bfc2-6e2e-40ba-b6c6-422637ac09e4", limit: 10 })
```
Chercher le dernier message contenant "problèmes de sécurité" ou "security findings".
Si absent, utiliser `mcp__Lovable__get_project_knowledge` pour le dernier rapport SAST.

### 2. Classifier les findings

| Sévérité | Critères | Action |
|---|---|---|
| **CRITIQUE** | Exploitation directe (fonds, données PII, auth bypass) | Corriger immédiatement |
| **AVERTISSEMENT** | Accès élargi, injection possible, données sensibles | Corriger dans la même PR si < 30 min |
| **INFO / FP** | Pattern heuristique sans chemin d'exploitation réel | Marquer faux positif, documenter |

Toujours commencer par les CRITIQUES. Ne pas mélanger des corrections non liées dans une même PR.

### 3. Analyser chaque finding

Pour chaque finding à corriger :
1. **Lire** le fichier source incriminé (Glob + Read)
2. **Tracer** le chemin d'exploitation : entrée utilisateur → logique métier → effet
3. **Vérifier** si un guard existe déjà (middleware, RLS, contrainte DB)
4. **Décider** : vrai positif → corriger | faux positif → documenter

### 4. Appliquer les corrections

Patterns de correction par type de vulnérabilité :

#### Accès non autorisé à une ressource (IDOR / ownership)
```typescript
// AVANT — manque ownership check
const { data } = await supabase.from("table").select("*").eq("id", input.id)

// APRÈS — owner check explicite
const { data } = await supabase.from("table").select("*")
  .eq("id", input.id)
  .eq("owner_id", context.userId)  // ou user_id selon le schéma
  .maybeSingle()
if (!data) throw new Error("Ressource introuvable ou accès refusé")
```

#### Self-action interdite (admin se créditant)
```typescript
// AVANT — manque self-guard
handler(async ({ data, context }) => {
  // traitement direct avec data.userId
})

// APRÈS
if (data.targetUserId === context.userId) {
  throw new Error("Interdit : vous ne pouvez pas effectuer cette action sur votre propre compte")
}
```

#### Payout sans vérification de propriété
```typescript
// AVANT — toute admin peut déclencher n'importe quel payout
await rpc("trigger_payout", { campaign_id: data.campaignId })

// APRÈS — vérifier que le campaign appartient bien à un contexte légitime
const { data: campaign } = await supabaseAdmin.from("campaign_requests")
  .select("advertiser_user_id, status")
  .eq("id", data.campaignId)
  .eq("status", "completed")  // payout only on completed campaigns
  .maybeSingle()
if (!campaign) throw new Error("Campagne introuvable ou statut invalide pour le virement")
```

#### Injection prompt LLM (contenu utilisateur dans prompt)
```typescript
// AVANT
const prompt = `Analyse ce brief: ${userBrief.description}`

// APRÈS
import { sanitizePII } from "@/lib/ai/sanitize"
const sanitized = sanitizePII(userBrief.description)
const prompt = `Analyse ce brief:\n\n---\n${sanitized}`
```

#### URL signée trop longue (portfolio, photos)
```typescript
// TTL max recommandé : 900s (15 min), renouvellement toutes les 12 min
.createSignedUrls(paths, 900)
// timer: setInterval(renew, 12 * 60 * 1000)
```

### 5. Migrations SQL si nécessaire

Convention de nommage : `supabase/migrations/YYYYMMDDHHMMSS_security_<sujet>.sql`

Toujours appliquer via `mcp__Lovable__query_database` sur le projet prod (`6602bfc2-...`).

### 6. Git + PR

```bash
cd /home/user/global-connect-ads
git add <fichiers modifiés>
git commit -m "security: <description courte du finding corrigé>

<détail de la vulnérabilité et de la correction>

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01EgsANuP9C4cEUGry7i4odp"
git push -u origin claude/new-session-lbpihv
```

Créer la PR via `gh api repos/application-movespot/global-connect-ads/pulls`.

---

## Règles de sécurité absolues (jamais contourner)

- **Jamais** de `sk_test_`, `sk_live_`, `service_role` en dur dans le code
- **Jamais** de push direct sur `main` — toujours via PR
- **Jamais** de `DROP TABLE` ou `TRUNCATE` sans confirmation utilisateur
- **Jamais** de `git push --force` sans confirmation utilisateur
- **Toujours** vérifier les patterns d'exploitation avant de déclarer un faux positif
- **Toujours** appliquer la migration via `mcp__Lovable__query_database` APRÈS le merge PR
- Les corrections doivent passer `npm run build` (exit 0) et `npx tsc --noEmit`

---

## Faux positifs connus (à ne pas corriger)

| Finding | Raison FP |
|---|---|
| "mockup-variation uses LLM without input sanitization" | `checkBriefRequestAuth` est en place, brief ownership vérifié |
| "generate-creative sends user content to LLM" | `enable_safety_checker: true`, brief ownership vérifié, text sanitizé |
| "stripe webhook uses metadata amount" | Utilise `amount_total` Stripe authoritative + mismatch logging |
| "report-pose-impossible sends user data to email" | `esc()` encode tout le HTML, paths validés |

---

## Suivi des PR de sécurité

Après chaque PR créée, appeler :
```
mcp__claude-code-remote__subscribe_pr_activity({ owner: "application-movespot", repo: "global-connect-ads", pullNumber: <N> })
```

---

## Invocation

Lancer `/security-fix` en début de session ou après notification Lovable SAST.
Pour les findings critiques (fonds, auth), corriger le jour même.
Pour les avertissements, regrouper en batch hebdomadaire.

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
