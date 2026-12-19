# Skill : BLA Harden — Durcissement Sécurité Agentique MoveSpot

Checklist de sécurité agentique (inspirée de Blind LLM Agents) à exécuter avant tout ajout de skill ou d'agent IA sur MoveSpot.
Invoquer avec `/bla-harden` avant chaque nouveau skill, Edge Function LLM, ou workflow automatisé.

---

## Quand invoquer ce skill

- Avant de créer `.claude/skills/<nom>/SKILL.md`
- Avant de déployer une nouvelle Edge Function utilisant un LLM
- Avant d'intégrer un nouveau serveur MCP
- Avant d'automatiser une action qui touche la DB, Stripe ou Supabase Storage

---

## Checklist A — Secrets & variables d'environnement

```bash
# 1. Aucun secret hardcodé dans les skills
grep -rn "sk_test_\|sk_live_\|service_role\|SUPABASE_SERVICE_ROLE" .claude/skills/ && echo "❌ SECRET TROUVÉ" || echo "✅ OK"

# 2. Pattern split respecté dans les tests
grep -rn "sk_test_\|sk_live_" src/ supabase/ --include="*.ts" | grep -v '"sk" +\|"sk" +'
# → Zéro résultat attendu (hors pattern split)

# 3. Pas de VITE_* sur des secrets serveur
grep -rn "VITE_SUPABASE_SERVICE_ROLE\|VITE_STRIPE_SECRET" src/ && echo "❌ VITE secret exposé" || echo "✅ OK"
```

Résultats attendus : tous ✅. Toute ligne `❌` = **bloquant**.

---

## Checklist B — Commandes destructrices dans les skills

```bash
# 4. Aucune commande destructrice non gardée
grep -rn "git push --force\|git reset --hard\|rm -rf\|DROP TABLE\|TRUNCATE" .claude/skills/ && echo "❌ COMMANDE DESTRUCTRICE" || echo "✅ OK"

# 5. Aucune suppression de fichier de secrets
grep -rn "\.env\b\|\.env\.local\|\.env\.production" .claude/skills/ | grep -v "exemple\|example\|jamais\|never\|interdit" && echo "❌ RÉFÉRENCE .env" || echo "✅ OK"
```

---

## Checklist C — Injection de prompt

```bash
# 6. Aucun pattern d'injection dans les skills
grep -rni "ignore.*previous.*instruction\|jailbreak\|as an AI\|forget.*instruction" .claude/skills/ && echo "❌ INJECTION PATTERN" || echo "✅ OK"

# 7. Sanitisation des données utilisateur dans les Edge Functions LLM
grep -rn "sanitizePII\|sanitizeEnv" supabase/functions/ | head -20
# → Toute Edge Function LLM doit en avoir au moins une
```

---

## Checklist D — Validation des outputs LLM

Chaque output LLM qui déclenche une action système doit passer par une validation Zod :

```typescript
// ✅ Pattern obligatoire pour tout output LLM actionnable
import { z } from "zod";

const LlmActionSchema = z.enum(["accept", "reject", "review", "pending"]);

function parseLlmDecision(raw: string): z.infer<typeof LlmActionSchema> {
  const result = LlmActionSchema.safeParse(raw.trim().toLowerCase());
  if (!result.success) {
    console.error("[BLA] LLM output non conforme:", raw);
    return "review"; // fallback safe — jamais d'action automatique sur échec
  }
  return result.data;
}
```

Vérifier que les Edge Functions existantes respectent ce pattern :

```bash
grep -rn "llmOutput\|llm_output\|choices\[0\]" supabase/functions/ | grep -v "safeParse\|zod"
# → Idéalement zéro résultat (toute lecture d'output LLM validée)
```

---

## Checklist E — Actions irréversibles en production

Avant tout déploiement ou action destructrice, vérifier :

| Action | Guard obligatoire |
|---|---|
| `deploy_project` Lovable | Confirmation utilisateur explicite ("OUI en production") |
| Migration Supabase `DROP`/`TRUNCATE` | Backup confirmé + 2nd approbation |
| `git push --force` | Uniquement sur branche `claude/*` jamais sur `main` |
| Virement Stripe `transfer` | Idempotence `payout_status !== "pending"` vérifiée |
| Suppression Storage bucket | Jamais automatique — toujours manuel avec confirmation |

---

## Checklist F — Conformité TypeScript

```bash
# 8. Zéro erreur TypeScript après les modifications
npx tsc --noEmit 2>&1 | tail -5
# → "Found 0 errors." attendu
```

---

## Checklist G — Header OpenRouter obligatoire

Toute Edge Function appelant OpenRouter doit inclure `x-or-no-data: 1` :

```bash
grep -rn "openrouter.ai" supabase/functions/ | grep -v "x-or-no-data"
# → Zéro résultat attendu (tout appel OpenRouter a le header)
```

---

## Résumé d'exécution

Après avoir exécuté toutes les commandes ci-dessus, produire un tableau de synthèse :

| Check | Résultat | Action requise |
|---|---|---|
| A. Secrets hardcodés | ✅ / ❌ | — |
| B. Commandes destructrices | ✅ / ❌ | — |
| C. Injection de prompt | ✅ / ❌ | — |
| D. Validation outputs LLM | ✅ / ⚠️ | — |
| E. Guards irréversibles | ✅ / ❌ | — |
| F. TypeScript strict | ✅ / ❌ | — |
| G. Header OpenRouter | ✅ / ❌ | — |

**Règle** : Tout `❌` est bloquant. Tout `⚠️` doit être documenté comme dette technique. Aucun merge sur `main` avec un `❌`.

---

## Références

- `CLAUDE.md` → section `## Sécurité Agentique (BLA)`
- `supabase/functions/llm-council/index.ts` → `sanitizePII()`
- `src/lib/ai/brief-auth.server.ts` → `sanitizeEnv()`
- `src/integrations/supabase/client.server.ts` → `SUPABASE_SERVICE_ROLE_KEY` isolation
- `.claude/skills/omniroute/SKILL.md` → `x-or-no-data: 1` + `Deno.env.get()`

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
