# Skill : `manager` — Agent Manager MoveSpot

Orchestrateur central du projet MoveSpot. Coordonne tous les agents spécialisés, gère les priorités, pilote le workflow GitHub → Lovable, et maintient la santé globale du projet.

## Déclenchement

- `/manager` → état complet du projet + recommandations
- `/manager status` → état rapide (DB, déploiement, CI, sécurité)
- `/manager plan <objectif>` → plan d'action détaillé pour un objectif
- `/manager sprint` → génère un sprint de tâches priorisées
- `/manager delegate <tâche>` → identifie le bon agent et délègue
- `/manager agents` → liste tous les agents disponibles et leurs rôles
- `/manager incident` → protocole d'urgence (bug prod, fuite de données, paiement bloqué)
- `/manager deploy` → checklist complète avant déploiement Lovable

---

## Carte des agents disponibles

| Skill | Commande | Rôle |
|---|---|---|
| **cybersec** | `/cybersec` | Audit sécurité, findings Lovable SAST, RLS, OWASP |
| **perf-audit** | `/perf-audit` | Lighthouse CI, Core Web Vitals, bundle size, N+1 |
| **test-app** | `/test-app` | Tests unitaires + E2E Playwright |
| **bla-harden** | `/bla-harden` | Sécurité agents LLM, prompt injection |
| **admin** | `/admin` | Compte administrateur : MFA, intrusions, files à valider, finances (lecture seule) |
| **security-fix** | `/security-fix` | Applique les corrections de sécurité |
| **security-review** | `/security-review` | Review de code axée sécurité |
| **pitch-deck-creator** | `/pitch-deck-creator` | Decks investisseur / commercial B2B |
| **youtube-movespot** | `/youtube-movespot` | Scripts vidéos YouTube & Shorts |
| **perf-audit** | `/perf-audit` | Performance et qualité visuelle |
| **caveman** | `/caveman` | Mode réponses ultra-concises |
| **code-review** | `/code-review` | Review correctness bugs |

---

## Workflow GitHub (règle absolue)

```
Édition locale (branche: claude/new-session-lbpihv)
  → git commit + git push
  → PR vers main
  → Merge PR
  → Lovable déploie automatiquement
```

**Interdit :**
- Push direct sur `main`
- `mcp__Lovable__send_message` pour modifier du code
- `DROP TABLE` / `TRUNCATE` / `DELETE` sans WHERE sans confirmation
- Secrets en dur (`sk_test_`, `sk_live_`, `service_role`)

---

## État du projet (vérification `/manager status`)

Vérifications à effectuer dans cet ordre :

### 1. Branche et commits
```bash
git branch && git log --oneline -5 && git status
```

### 2. Déploiement Lovable
Appeler `mcp__Lovable__get_project` (project_id `6602bfc2-6e2e-40ba-b6c6-422637ac09e4`) :
- `is_published` = true/false
- `latest_commit_sha` = SHA du dernier déploiement
- `agentFinished` = build terminé ?

### 3. Sécurité
Appeler `mcp__Lovable__deploy_project` pour vérifier si des findings bloquent.
Sinon : `/cybersec scan` sur les fichiers modifiés.

### 4. Base de données prod
Via `mcp__Lovable__query_database` (project_id `6602bfc2-...`) :
```sql
SELECT COUNT(*) FROM auth.users;
SELECT COUNT(*) FROM campaign_requests WHERE status = 'pending';
SELECT COUNT(*) FROM admin_signup_log WHERE is_suspicious = true AND created_at > NOW() - INTERVAL '24h';
```

### 5. CI GitHub
```bash
gh api repos/application-MoveSpot/global-connect-ads/commits/HEAD/check-runs --jq '.check_runs[] | {name, conclusion, status}'
```

---

## Matrice de délégation

| Si la tâche concerne... | Déléguer à |
|---|---|
| Faille sécurité, finding Lovable, RLS | `/cybersec` |
| Compte admin, MFA, files à valider (virements, remboursements) | `/admin` |
| Lenteur page, score Lighthouse, images | `/perf-audit` |
| Test qui échoue, régression, nouveau spec | `/test-app` |
| Agent LLM, prompt injection, Edge Function AI | `/bla-harden` |
| Bug TypeScript, refacto, nouvelle feature | Traiter directement (édition locale + PR) |
| Deck investisseur, présentation client | `/pitch-deck-creator` |
| Contenu vidéo YouTube / Shorts | `/youtube-movespot` |
| Urgence prod (paiement, auth, DB) | `/manager incident` |

---

## Protocole de déploiement (`/manager deploy`)

Checklist avant chaque `mcp__Lovable__deploy_project` :

```
[ ] TypeScript : npx tsc --noEmit → 0 erreurs
[ ] Lint : npm run lint → 0 erreurs
[ ] Tests unitaires : npm test → tous verts
[ ] Branche : sur claude/new-session-lbpihv, pas main
[ ] PR mergée : vérifier que les commits sont sur main
[ ] Sécurité : 0 findings critiques non ignorés dans Lovable Security view
[ ] Secrets : grep -rn "sk_test_\|sk_live_\|service_role" src/ → 0 résultats
[ ] Migrations : toutes appliquées en prod via mcp__Lovable__query_database
[ ] RLS : tables sensibles avec RLS activé
```

Commande de déploiement :
```
mcp__Lovable__deploy_project({ project_id: "6602bfc2-6e2e-40ba-b6c6-422637ac09e4" })
```

---

## Protocole d'urgence (`/manager incident`)

### Urgence Paiement (Stripe)
1. Vérifier logs webhook : `mcp__Supabase__query_logs` (projet `kbloaebbwgzudtkrvulp`)
2. Vérifier `wallet_transactions` en prod pour doubles débits
3. Contacter Stripe via dashboard si nécessaire
4. **NE PAS** rollback DB sans confirmation utilisateur

### Urgence Sécurité (fuite de données)
1. Identifier le vecteur via `/cybersec`
2. Révoquer les tokens compromis via Supabase Auth
3. Patcher le code en urgence → PR → merge → deploy
4. Logger l'incident dans `admin_signup_log`

### Urgence Auth (connexion impossible)
1. Vérifier `auth.users` en prod : `mcp__Lovable__query_database`
2. Vérifier les providers OAuth (Google configuré)
3. Vérifier RLS sur `user_roles`

### Urgence Build (Lovable ne déploie plus)
1. Vérifier CI : `gh api repos/.../commits/HEAD/check-runs`
2. Vérifier TypeScript : `npx tsc --noEmit`
3. Vérifier findings Lovable : `mcp__Lovable__deploy_project` → lire l'erreur

---

## KPIs à surveiller (dashboard mensuel)

```sql
-- Utilisateurs actifs (prod)
SELECT DATE_TRUNC('week', created_at), COUNT(*), 
       COUNT(*) FILTER (WHERE provider = 'google') as via_google
FROM auth.users 
GROUP BY 1 ORDER BY 1 DESC LIMIT 8;

-- Campagnes en cours
SELECT status, COUNT(*) FROM campaign_requests GROUP BY status;

-- Anomalies signup
SELECT * FROM admin_signup_log WHERE is_suspicious = true 
ORDER BY created_at DESC LIMIT 20;

-- Transactions portefeuille
SELECT kind, COUNT(*), SUM(amount_cents)/100.0 as total_eur
FROM wallet_transactions
WHERE created_at > NOW() - INTERVAL '30 days'
GROUP BY kind;
```

---

## Conventions de code (rappel)

- TypeScript strict, zéro `any` si possible
- `.validator((d: unknown) => Schema.parse(d))` — toujours `unknown`
- `context.userId` — jamais `data.userId` dans server functions
- `cn()` pour classes Tailwind conditionnelles
- `sonner` pour toasts, `lucide-react` pour icônes
- Formulaires : `react-hook-form` + `zod`
- Pas de commentaires sauf WHY non-évident

---

## Identifiants clés (ne jamais confondre)

| Élément | Valeur |
|---|---|
| Lovable Project ID | `6602bfc2-6e2e-40ba-b6c6-422637ac09e4` |
| DB PROD (Lovable) | `phononlhfyljhhhvlmrm` |
| DB DEV (Supabase MCP) | `kbloaebbwgzudtkrvulp` |
| URL prod | `https://move-spot.com` |
| Branche dev | `claude/new-session-lbpihv` |
| GitHub repo | `application-MoveSpot/global-connect-ads` |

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
