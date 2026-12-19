# Skill : Routage Intelligent Multi-Modèles IA — MoveSpot

Architecture de routage IA économique et résiliente pour les Edge Functions de MoveSpot.
Lis ce fichier avant d'écrire ou modifier toute Edge Function utilisant un LLM.

---

## Principe : le bon modèle pour la bonne tâche

| Complexité | Latence cible | Modèles recommandés | Coût indicatif |
|---|---|---|---|
| **Simple** (classification, extraction courte, traduction) | < 1 s | `llama-3.1-8b-instruct`, `mistral-7b-instruct` | Très faible |
| **Intermédiaire** (rédaction brief, analyse sémantique) | < 3 s | `claude-haiku-5-5`, `gpt-4o-mini` | Faible |
| **Avancé** (validation légale, analyse multi-documents, Council) | < 10 s | `claude-sonnet-5-5`, `gpt-4o` | Moyen |
| **Vision / Critique** (vérification photo de pose, covering) | < 15 s | `claude-sonnet-5-5` (vision), `gpt-4o` (vision) | Élevé |

---

## Routeur central — `src/lib/ai/router.ts`

```typescript
export type AiTaskComplexity = "simple" | "intermediate" | "advanced" | "vision";

interface RouteConfig {
  model: string;
  maxTokens: number;
  timeoutMs: number;
  provider: "openrouter" | "anthropic" | "openai";
}

const ROUTES: Record<AiTaskComplexity, RouteConfig> = {
  simple: {
    model: "meta-llama/llama-3.1-8b-instruct",
    maxTokens: 512,
    timeoutMs: 3_000,
    provider: "openrouter",
  },
  intermediate: {
    model: "anthropic/claude-haiku-5-5",
    maxTokens: 1_024,
    timeoutMs: 8_000,
    provider: "openrouter",
  },
  advanced: {
    model: "anthropic/claude-sonnet-5-5",
    maxTokens: 4_096,
    timeoutMs: 25_000,
    provider: "openrouter",
  },
  vision: {
    model: "anthropic/claude-sonnet-5-5",
    maxTokens: 2_048,
    timeoutMs: 30_000,
    provider: "openrouter",
  },
};

export function getRoute(complexity: AiTaskComplexity): RouteConfig {
  return ROUTES[complexity];
}
```

---

## Fallback automatique

```typescript
// supabase/functions/_shared/ai-call.ts
export async function callWithFallback(
  prompt: string,
  complexity: AiTaskComplexity,
  fallbackComplexity?: AiTaskComplexity,
): Promise<string> {
  const route = getRoute(complexity);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), route.timeoutMs);

  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      signal: controller.signal,
      method: "POST",
      headers: {
        Authorization: `Bearer ${Deno.env.get("OPENROUTER_API_KEY")}`,
        "Content-Type": "application/json",
        "X-Title": "MoveSpot",
        "HTTP-Referer": "https://move-spot.com",
        "x-or-no-data": "1",          // zéro rétention OpenRouter
      },
      body: JSON.stringify({
        model: route.model,
        messages: [{ role: "user", content: prompt }],
        max_tokens: route.maxTokens,
      }),
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.choices[0].message.content;
  } catch (err) {
    clearTimeout(timer);
    if (fallbackComplexity) {
      console.warn(`[omniroute] Fallback ${complexity} → ${fallbackComplexity}:`, err);
      return callWithFallback(prompt, fallbackComplexity);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
```

---

## Catalogue de tâches MoveSpot

| Edge Function | Complexité | Modèle |
|---|---|---|
| `faq-chatbot` | `simple` | llama-3.1-8b |
| `brief-analysis` (extraction tags/zones) | `intermediate` | claude-haiku |
| `llm-council` (analyse brief complète) | `advanced` | claude-sonnet (3×) |
| `photo-validation` (4 photos pose véhicule) | `vision` | claude-sonnet vision |
| `rc-pro-ocr` (extraction date expiry RC Pro) | `intermediate` | claude-haiku |
| `creative-brief-scoring` | `intermediate` | claude-haiku |

---

## Sécurité & conformité

- `OPENROUTER_API_KEY` **uniquement** via `Deno.env.get()` — jamais en clair, jamais `VITE_*`
- Header `x-or-no-data: 1` **obligatoire** sur toutes les requêtes OpenRouter (zéro rétention)
- Anonymiser les PII avant envoi : email, téléphone, SIRET, numéro de plaque, IBAN
- Rate-limit par utilisateur via `llm_council_calls` ou table dédiée

---

## Checklist avant déploiement d'une Edge Function IA
- [ ] Complexité choisie documentée (`simple` / `intermediate` / `advanced` / `vision`)
- [ ] Fallback défini si timeout critique
- [ ] `x-or-no-data: 1` présent
- [ ] PII anonymisées avant le prompt
- [ ] `OPENROUTER_API_KEY` lu via `Deno.env.get()` uniquement
- [ ] Rate-limit en base de données
- [ ] Timeout ≤ valeur de la table `ROUTES`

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
