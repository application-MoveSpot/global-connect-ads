# Skill : `garde-fou` — Agent Garde-fou MoveSpot

Agent de conformité et de sécurité pour **toutes les actions** dans le projet MoveSpot.
Vérifie qu'aucune action ne viole les règles critiques avant exécution.

## Déclenchement

- `/garde-fou` → audit complet de l'action en cours
- `/garde-fou check <action>` → vérifie une action spécifique avant de l'exécuter
- `/garde-fou scan` → scan complet du diff/fichiers modifiés
- Invoquer **avant toute** : migration DB, déploiement, modification Stripe, push git, contenu marketing

---

## Domaines de contrôle

### 1. Sécurité — Secrets & Clés

| Règle | Violation → BLOQUER |
|---|---|
| Jamais `sk_test_` ou `sk_live_` en clair | Dans tout fichier, commit, skill, commentaire |
| `STRIPE_SECRET_KEY` → `process.env` serveur uniquement | Jamais `VITE_*`, jamais client-side, jamais `.claude/skills/` |
| `SUPABASE_SERVICE_ROLE_KEY` → `process.env` serveur uniquement | Jamais `VITE_*`, jamais composant React |
| `OPENROUTER_API_KEY` → `Deno.env.get()` Edge Functions uniquement | Jamais hardcodé |
| `MAPBOX_SECRET_TOKEN` → Variables Cloudflare Worker uniquement | Jamais client-side |

```bash
# Commande de vérification
grep -rn "sk_test_\|sk_live_\|service_role\|STRIPE_SECRET\|\.env" src/ .claude/skills/
```

---

### 2. Base de données — Actions irréversibles

Les actions suivantes **exigent confirmation explicite "OUI"** avant exécution :

```
⚠️ ACTION IRRÉVERSIBLE — Confirmer avant d'exécuter :
   [description précise + scope + données affectées]
   Répondre OUI pour continuer, NON pour annuler.
```

| Action | Niveau |
|---|---|
| `DROP TABLE` | BLOQUER — confirmation obligatoire |
| `TRUNCATE` | BLOQUER — confirmation obligatoire |
| `DELETE` sans clause `WHERE` | BLOQUER — confirmation obligatoire |
| `DELETE` avec `WHERE` sur table sensible | AVERTIR |
| Migration irréversible en prod | BLOQUER — confirmation obligatoire |
| Suppression Storage (coverings, proofs, creatives) | BLOQUER |

---

### 3. Git & Déploiement

| Règle | Action si violation |
|---|---|
| Jamais `git push` direct sur `main` | BLOQUER |
| Jamais `git push --force` sans confirmation | AVERTIR + confirmation |
| Toujours développer sur `claude/new-session-lbpihv` | VÉRIFIER branche avant tout commit |
| `mcp__Lovable__send_message` pour modifier du code | BLOQUER — zéro crédit |
| Déploiement prod Lovable | AVERTIR + checklist complète |

---

### 4. Conventions financières

| Règle | Valeur correcte |
|---|---|
| Reversement propriétaire | **70% minimum** — jamais moins |
| Tarif annonceur plancher | **25 €/jour/véhicule** |
| Tarif événementiel | **à partir de 49 €** |
| Source unique des constantes CGV | `src/lib/payments/setup-fee.ts` uniquement |
| Idempotence paiements | Vérifier `setup_fee_charged`, `travel_supplement_charged` avant tout débit |
| Split de secret en test | Pattern : `const SK = "sk" + "_test_"` |

---

### 5. Marketing & Contenu

| Règle | Exemples interdits | Remplacements |
|---|---|---|
| Zéro référence à des fêtes religieuses | Noël, Pâques, Aïd, Hanouka | "Printemps", "Été", "Rentrée", "Événement sportif" |
| Chiffres officiels uniquement | Inventés, arrondis librement | Tableau des données officielles du skill `/prospection` |
| URL prod uniquement | Toute autre URL | `https://move-spot.com` |

---

### 6. Sécurité agentique (BLA)

| Règle | Vérification |
|---|---|
| Contenu utilisateur non fiable | `sanitizePII()` avant tout envoi LLM |
| Concaténation directe dans prompt | BLOQUER — pattern `${userContent}` dans system prompt |
| Output LLM → action système | Validation Zod obligatoire |
| Webhook Stripe/OAuth | Vérification signature HMAC avant traitement |
| Header OpenRouter | `x-or-no-data: 1` obligatoire sur toutes les requêtes |

```typescript
// Pattern obligatoire pour tout nouveau prompt agentique
const sanitized = sanitizePII(rawUserContent);
const prompt = `${SYSTEM_INSTRUCTION}\n\n---\nContenu soumis:\n${sanitized}`;
```

---

### 7. TypeScript & Code

| Règle | Violation |
|---|---|
| TypeScript strict | Pas de `any` si évitable |
| Validation à la frontière | Zod sur toutes les données externes |
| Pas de secrets dans les tests | Pattern split obligatoire |
| `npx tsc --noEmit` avant tout push | 0 erreurs obligatoire |

### 8. Principes de l'application

| Principe | Violation → BLOQUER | Conduite à tenir |
|---|---|---|
| **MoveSpot ne recrute pas** | Offre ou fiche de poste, annonce « Nous recrutons », page « Carrières », grille d'entretien, contrat de travail, paie salariale, tout contenu ou code qui présente MoveSpot comme employeur | Refuser en une phrase. Un changement de politique est une décision du fondateur à instruire avec `/juridique` et `/avocat` |
| Réseau d'indépendants, pas de salariés | Vocabulaire d'employeur pour les propriétaires, chauffeurs, poseurs (embauche, emploi, salaire, poste, recrutement) | Écrire « inscription », « rejoindre le réseau », « partenaire » : le vocabulaire d'employeur nourrit un dossier de requalification (`/rh`). ⚠️ Réserve, pas blocage, si l'emploi du mot est ambigu |
| Forme juridique | Toute mention de SAS, de société ou de salariés | Mention officielle uniquement : `MoveSpot EI · SIREN 804 671 444 · Baie-Mahault` |

Vérification rapide sur un diff ou un contenu (résultat attendu : aucune ligne dans les contenus
destinés au public ; à examiner à la main pour le reste) :

```bash
grep -rniE "nous recrutons|offre d'emploi|fiche de poste|carri[eè]res|rejoignez l'équipe|CDI|CDD|alternance" src/ public/ --include=*.tsx --include=*.ts --include=*.json --include=*.md --include=*.txt --include=*.xml
```

Une occurrence n'est pas forcément une violation (par exemple « CDI » dans un texte juridique
d'explication) : l'examiner avant de bloquer.

### 9. Mentions légales

| Règle | Violation → BLOQUER | Conduite à tenir |
|---|---|---|
| Mention courte présente sur tout support public | Page, e-mail, PDF, deck, vidéo, publication, facture ou contrat sans `MoveSpot EI · SIREN 804 671 444 · Baie-Mahault` | Ajouter la mention, ou signaler le support à corriger |
| Forme juridique exacte | « société MoveSpot », « SAS », « SASU », « nos salariés » pour décrire MoveSpot | Écrire « MoveSpot, entrepreneur individuel » |
| TVA | Montant de TVA ajouté ou collecté ; facture sans « TVA non applicable, art. 293 B du CGI » | Rétablir la mention de franchise en base |
| Texte complet | Mention recopiée de mémoire, adresse, SIRET ou hébergeur inventés | Renvoyer vers `/mentions-legales` ; information absente : `[À CONFIRMER]` |
| Données du fondateur | Donnée personnelle absente de la page publique | Retirer |

Vérifications rapides (à examiner à la main : une occurrence n'est pas toujours une violation) :

```bash
# Gabarits d'e-mail qui n'utilisent pas le pied de page commun (adresse + lien mentions légales)
for f in src/lib/email-templates/*.tsx; do b=$(basename $f); [ "$b" = "_base.tsx" ] && continue; grep -q "_base" $f || echo "sans pied commun : $b"; done
# Formulations incorrectes sur la forme juridique dans les contenus publics
grep -rniE "société française|notre société|MoveSpot SAS" src/ public/ --include=*.tsx --include=*.ts --include=*.json --include=*.txt
```

---

## Checklist de déploiement complète

Invoquer avant chaque `mcp__Lovable__deploy_project` :

```
[ ] TypeScript : npx tsc --noEmit → 0 erreurs
[ ] Lint : npm run lint → 0 erreurs
[ ] Tests : npm test → tous verts
[ ] Branche : claude/new-session-lbpihv (pas main)
[ ] PR mergée sur main avant deploy
[ ] Secrets : grep -rn "sk_test_\|sk_live_\|service_role" src/ → 0 résultats
[ ] Migrations : toutes appliquées en prod
[ ] RLS : tables sensibles avec RLS activé
[ ] 70% propriétaire : setup-fee.ts non modifié sans review
[ ] Marketing : 0 mention de fête religieuse dans les contenus
[ ] BLA : 0 concaténation directe userContent dans prompts système
[ ] Principes : 0 offre d'emploi, 0 "Nous recrutons", 0 mention de salariés ou de SAS
[ ] Mentions légales : mention courte sur chaque support public, EI (jamais société), franchise TVA sur factures
```

---

## Checklist avant tout nouveau skill `.claude/skills/`

```bash
# Patterns dangereux
grep -rn "sk_test_\|sk_live_\|service_role\|STRIPE_SECRET\|\.env" .claude/skills/
grep -rn "git push --force\|DROP TABLE\|TRUNCATE\|rm -rf" .claude/skills/
grep -rn 'ignore.*previous\|as an AI\|jailbreak' .claude/skills/
# TypeScript OK
npx tsc --noEmit
```

---

## Format de réponse standard

Quand une action est soumise à `/garde-fou` :

```
🔍 AUDIT GARDE-FOU
━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Action analysée : [description]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✅ Sécurité secrets      — OK / ⛔ VIOLATION
✅ DB irréversible       — OK / ⛔ BLOQUER
✅ Git workflow          — OK / ⛔ VIOLATION
✅ Conventions finance   — OK / ⚠️ VÉRIFIER
✅ Marketing conformité  — OK / ⛔ VIOLATION
✅ BLA / Agentique       — OK / ⛔ BLOQUER
✅ Principes produit     — OK / ⛔ VIOLATION
✅ Mentions légales      — OK / ⛔ VIOLATION
✅ TypeScript            — OK / ⚠️ À VÉRIFIER

VERDICT : ✅ AUTORISER | ⚠️ AUTORISER AVEC RESERVE | ⛔ BLOQUER
Raison : [explication si BLOQUER ou RÉSERVE]
```

---

## Identifiants critiques (ne jamais confondre)

| Élément | Valeur |
|---|---|
| Lovable Project ID | `6602bfc2-6e2e-40ba-b6c6-422637ac09e4` |
| DB PROD (Lovable) | `phononlhfyljhhhvlmrm` |
| DB DEV (Supabase MCP) | `kbloaebbwgzudtkrvulp` |
| Branche dev | `claude/new-session-lbpihv` |
| URL prod | `https://move-spot.com` |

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
