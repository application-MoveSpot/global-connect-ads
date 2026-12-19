# Skill : Architecture Modulaire & Intégrations Plug-and-Play — MoveSpot

Concevoir chaque nouvelle brique MoveSpot comme un module isolé, typé, testable et sans couplage fort.
Lis ce fichier avant d'implémenter un nouveau connecteur, webhook, notification ou export.

---

## Principe : Bounded Context par brique

Chaque intégration vit dans son propre dossier sous `src/lib/` et expose **uniquement** une API publique typée. Le reste est privé.

```
src/lib/
  payments/        ← Stripe (checkout, webhooks, virements)
  campaigns/       ← Logique campagnes
  fleet/           ← Gestion flotte propriétaire
  missions/        ← Missions poseurs & créatifs ← NEW
  geo/             ← Mapbox, Leaflet, Turf.js
  tracking/        ← Suivi GPS campagnes
  ai/              ← Chatbot, LLM Council, brief analysis
  email/           ← React Email + @lovable.dev/email-js
  qr/              ← QR codes d'installation
  providers/       ← Logique prestataires (poseurs + créatifs)
  notifications/   ← Push / toast cross-rôles ← NEW pattern
  exports/         ← CSV, PDF rapports ← NEW pattern
```

---

## Contrat d'un module plug-and-play

Chaque module doit exposer exactement :

```typescript
// src/lib/<module>/index.ts — SEULE export publique
export type { ModuleConfig, ModuleEvent } from "./types";
export { createModule } from "./factory";
export { useModuleQuery, useModuleMutation } from "./hooks";
// Les fichiers internes ne sont pas re-exportés
```

### Structure interne type

```
src/lib/notifications/
  index.ts          ← API publique uniquement
  types.ts          ← Types & enums
  client.ts         ← Supabase / Edge Function calls
  hooks.ts          ← useQuery / useMutation TanStack Query
  helpers.ts        ← Utilitaires purs (testables sans mock)
  __tests__/
    helpers.test.ts ← Tests node:test, sans dépendances externes
```

---

## Pattern : connecteur Supabase isolé

```typescript
// src/lib/notifications/client.ts
import { supabase } from "@/integrations/supabase/client";
import type { Notification, NotificationInsert } from "./types";

// ✅ Toutes les requêtes DB de ce module sont ici, nulle part ailleurs
export async function fetchUserNotifications(userId: string): Promise<Notification[]> {
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data;
}

export async function markAsRead(notificationId: string): Promise<void> {
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId);
  if (error) throw error;
}
```

---

## Pattern : hook TanStack Query

```typescript
// src/lib/notifications/hooks.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchUserNotifications, markAsRead } from "./client";

const QUERY_KEY = (userId: string) => ["notifications", userId] as const;

export function useNotifications(userId: string) {
  return useQuery({
    queryKey: QUERY_KEY(userId),
    queryFn: () => fetchUserNotifications(userId),
    staleTime: 30_000,
    enabled: !!userId,
  });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: markAsRead,
    onSuccess: (_, notificationId) => {
      // Invalidation ciblée — pas de invalidateAll
      qc.invalidateQueries({ queryKey: ["notifications"] });
    },
  });
}
```

---

## Règles anti-couplage

| Interdit | Raison | Alternative |
|---|---|---|
| Import direct de `supabase` dans un composant React | Couplage fort | Passer par un hook du module |
| Logique métier dans un composant de route | Impossible à tester | Extraire dans `src/lib/<module>/helpers.ts` |
| `useQueryClient` dans un fichier `client.ts` | Mélange couches | Réserver aux `hooks.ts` |
| `fetch` direct dans un composant React | Sans retry/cache | Passer par TanStack Query |
| Partage d'état global via Context pour la logique serveur | Race conditions | TanStack Query = source de vérité |

---

## Idempotence & sécurité

Chaque opération d'écriture en base doit être idempotente :

```typescript
// ✅ Vérification du flag avant débit
if (mission.payout_status !== "pending") {
  throw new Error("Payout already processed");
}
// Équivalent aux flags : setup_fee_charged, travel_supplement_charged, incident_charge_cents > 0
```

---

## Tests d'un module

```typescript
// src/lib/notifications/__tests__/helpers.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatNotificationDate } from "../helpers";

test("formatNotificationDate affiche 'Aujourd'hui' pour la date du jour", () => {
  const now = new Date().toISOString();
  assert.equal(formatNotificationDate(now), "Aujourd'hui");
});
```

Lancer : `npm test` (node:test, --experimental-strip-types).

---

## Checklist avant intégration d'une nouvelle brique
- [ ] Dossier `src/lib/<module>/` créé avec `index.ts`, `types.ts`, `client.ts`, `hooks.ts`
- [ ] `index.ts` expose uniquement l'API publique
- [ ] Zéro import de `supabase` direct dans les composants utilisant ce module
- [ ] Au moins 1 test unitaire dans `__tests__/`
- [ ] Idempotence vérifiée pour toute opération financière ou de statut
- [ ] Invalidation TanStack Query ciblée (pas de `invalidateAll`)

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
