# Skill : `meta-agent` — Agent Technique Meta Developer

Expert en intégration Meta (Facebook/Instagram) : Graph API, permissions OAuth, webhooks, Meta Ads, Business Manager.
Couvre l'ensemble du cycle de vie d'une application Meta Developer — de la création à la publication en production.

## Déclenchement

- `/meta-agent` → diagnostic complet de l'intégration Meta
- `/meta-agent permissions` → audit des permissions du token actuel
- `/meta-agent token` → guide renouvellement/upgrade de token
- `/meta-agent webhooks` → setup et debug webhooks
- `/meta-agent ads` → Meta Ads API — campagnes, ad sets, créatifs
- `/meta-agent debug <erreur>` → diagnostic d'une erreur Graph API
- `/meta-agent instagram` → API Instagram Business
- `/meta-agent insights` → récupération des métriques de page/post

---

## Référentiel MoveSpot (contexte projet)

| Élément | Valeur |
|---|---|
| App Meta | MoveSpot (créée sous portfolio "Rakoun Klub") |
| Page Facebook | MoveSpot — `@movespot_pub` |
| Page ID | `463933336795813` |
| Host Graph API | `graph.facebook.com` |
| Token stocké | Environnement Claude Code → Network secrets → `graph.facebook.com` |
| Version API | v19.0 (utiliser toujours une version explicite) |

---

## Permissions Graph API

### Permissions nécessaires par cas d'usage

| Use case | Permissions requises |
|---|---|
| Lire les pages du compte | `pages_show_list` |
| Poster sur une page | `pages_manage_posts` + `pages_read_engagement` |
| Lire les stats de page | `pages_read_engagement` |
| Gérer les pubs | `ads_management` + `ads_read` |
| Lire les insights | `pages_read_engagement` + `read_insights` |
| Instagram posts | `instagram_basic` + `instagram_content_publish` |
| Instagram insights | `instagram_manage_insights` |
| Répondre aux messages | `pages_messaging` |

### Tokens — types et durées

| Type | Durée | Usage |
|---|---|---|
| User Access Token (court) | ~1-2h | Graph API Explorer uniquement |
| User Access Token (long) | ~60 jours | Renouvelable via `/oauth/access_token?grant_type=fb_exchange_token` |
| Page Access Token | illimité si généré depuis token long | Posts, gestion page |
| App Access Token | illimité | Webhooks, appels système |
| System User Token | illimité | Intégrations permanentes recommandées |

### Renouveler un token court en token long

```bash
# Échange user token court → long (60 jours)
curl -s "https://graph.facebook.com/v19.0/oauth/access_token" \
  -d "grant_type=fb_exchange_token" \
  -d "client_id=APP_ID" \
  -d "client_secret=APP_SECRET" \
  -d "fb_exchange_token=SHORT_TOKEN"

# Obtenir le page token permanent depuis le token long
curl -s "https://graph.facebook.com/v19.0/me/accounts?access_token=LONG_USER_TOKEN" \
  | jq '.data[] | select(.name == "MoveSpot") | {page_id: .id, page_token: .access_token}'
```

---

## Checklist permissions manquantes (MoveSpot actuel)

> Status au 2026-12-16 : token avec `pages_show_list` uniquement

- [ ] `pages_manage_posts` — **REQUIS pour poster**
- [ ] `pages_read_engagement` — **REQUIS pour poster + insights**
- [ ] `ads_management` — pour Meta Ads (campagnes payantes)
- [ ] `instagram_basic` — pour lier Instagram Business
- [ ] `instagram_content_publish` — pour poster sur Instagram

### Procédure ajout permissions (Graph API Explorer)

```
1. developers.facebook.com → Outils → Explorateur de l'API Graph
2. App : MoveSpot
3. "Ajouter une autorisation" → cocher :
   ✅ pages_manage_posts
   ✅ pages_read_engagement
4. "Générer un token d'accès" → autoriser
5. Mettre à jour le secret dans Claude Code :
   Environnement → Edit → Network secrets → graph.facebook.com → nouvelle valeur
```

---

## Appels Graph API courants

### Vérifier les permissions du token actuel

```bash
curl -s "https://graph.facebook.com/v19.0/me/permissions" \
  | jq '.data[] | select(.status == "granted") | .permission'
```

### Vérifier les infos du token (debug)

```bash
curl -s "https://graph.facebook.com/v19.0/debug_token?input_token=TOKEN&access_token=APP_ID|APP_SECRET" \
  | jq '{app_id, type, expires_at, scopes: .data.scopes}'
```

### Poster un texte sur la page

```bash
PAGE_TOKEN=$(curl -s "https://graph.facebook.com/v19.0/me/accounts" \
  | jq -r '.data[] | select(.id == "463933336795813") | .access_token')

curl -s -X POST "https://graph.facebook.com/v19.0/463933336795813/feed" \
  -H "Content-Type: application/json" \
  -d "{\"message\": \"Votre texte ici\", \"access_token\": \"$PAGE_TOKEN\"}"
```

### Poster une image avec légende

```bash
curl -s -X POST "https://graph.facebook.com/v19.0/463933336795813/photos" \
  -F "url=https://URL_IMAGE_PUBLIQUE" \
  -F "caption=Légende ici" \
  -F "access_token=$PAGE_TOKEN"
```

### Supprimer un post

```bash
curl -s -X DELETE "https://graph.facebook.com/v19.0/POST_ID?access_token=$PAGE_TOKEN"
```

### Insights d'un post

```bash
curl -s "https://graph.facebook.com/v19.0/POST_ID/insights?metric=post_impressions,post_clicks,post_reactions_by_type_total&access_token=$PAGE_TOKEN"
```

### Insights de la page (7 derniers jours)

```bash
curl -s "https://graph.facebook.com/v19.0/463933336795813/insights?metric=page_fans,page_views_total,page_post_engagements&period=week&access_token=$PAGE_TOKEN"
```

---

## Webhooks — Setup

### Enregistrer un webhook sur une page

```bash
# 1. Créer l'endpoint dans les routes TanStack (/src/routes/api/meta-webhook.ts)
# 2. Configurer dans le dashboard Meta Developer :
#    App Dashboard → Webhooks → "Page" → s'abonner aux champs

# Vérification du webhook (Meta envoie un GET avec hub.challenge)
# L'endpoint doit répondre hub.challenge pour valider l'abonnement

# Exemple de handler (Edge Function Supabase ou TanStack route)
# GET /api/meta-webhook?hub.mode=subscribe&hub.challenge=XXXX&hub.verify_token=VOTRE_TOKEN
# → retourner hub.challenge en plain text
```

### Champs webhook utiles

| Champ | Événement |
|---|---|
| `feed` | Nouveaux posts, commentaires |
| `messages` | Messages reçus sur la page |
| `mention` | @mentions |
| `page` | Changements page (admin, etc.) |
| `ratings` | Nouvelles notations |

---

## Meta Ads API

### Structure d'une campagne

```
Ad Account
  └── Campaign (objectif : REACH, TRAFFIC, CONVERSIONS...)
        └── Ad Set (budget, audience, placement)
              └── Ad (créatif : image/vidéo + texte)
```

### Créer une campagne simple

```bash
AD_ACCOUNT_ID="act_XXXX"  # Récupérer depuis Business Manager

# 1. Créer la campagne
curl -s -X POST "https://graph.facebook.com/v19.0/$AD_ACCOUNT_ID/campaigns" \
  -d "name=MoveSpot - Recrutement propriétaires Guadeloupe" \
  -d "objective=REACH" \
  -d "status=PAUSED" \
  -d "access_token=$PAGE_TOKEN"

# 2. Créer l'ad set
curl -s -X POST "https://graph.facebook.com/v19.0/$AD_ACCOUNT_ID/adsets" \
  -d "name=Propriétaires véhicules 971" \
  -d "campaign_id=CAMPAIGN_ID" \
  -d "daily_budget=1000" \
  -d "billing_event=IMPRESSIONS" \
  -d "optimization_goal=REACH" \
  -d "targeting={\"geo_locations\":{\"regions\":[{\"key\":\"971\"}]},\"age_min\":25,\"age_max\":55}" \
  -d "status=PAUSED" \
  -d "access_token=$PAGE_TOKEN"
```

---

## Instagram Business API

### Prérequis

- Page Facebook liée à un compte Instagram Business/Creator
- Permissions : `instagram_basic`, `instagram_content_publish`

### Récupérer l'ID du compte Instagram

```bash
curl -s "https://graph.facebook.com/v19.0/463933336795813?fields=instagram_business_account&access_token=$PAGE_TOKEN"
```

### Poster sur Instagram (image)

```bash
IG_ACCOUNT_ID="XXXX"

# Étape 1 : créer le media container
CONTAINER=$(curl -s -X POST "https://graph.facebook.com/v19.0/$IG_ACCOUNT_ID/media" \
  -d "image_url=URL_IMAGE_PUBLIQUE" \
  -d "caption=Votre légende #MoveSpot" \
  -d "access_token=$PAGE_TOKEN" | jq -r '.id')

# Étape 2 : publier
curl -s -X POST "https://graph.facebook.com/v19.0/$IG_ACCOUNT_ID/media_publish" \
  -d "creation_id=$CONTAINER" \
  -d "access_token=$PAGE_TOKEN"
```

---

## Codes d'erreur courants

| Code | Message | Solution |
|---|---|---|
| 190 | Invalid OAuth access token | Token expiré → régénérer |
| 200 | Permissions error | Ajouter la permission manquante |
| 283 | Requires pages_read_engagement | Ajouter `pages_read_engagement` au token |
| 100 | Invalid parameter | Vérifier les paramètres de la requête |
| 10 | App does not have permission | App pas en mode live ou permission non approuvée |
| 368 | Temporarily blocked | Trop de requêtes → rate limit |
| 4 | App request limit reached | Attendre ou réduire la fréquence d'appel |

### Rate limits Graph API

| Type | Limite |
|---|---|
| App-level | 200 calls / hour / user |
| Page-level | 4800 calls / 24h |
| Ads API | Variable selon niveau de dépense |

---

## Sécurité — règles absolues

- **Jamais** de token en clair dans un fichier `.claude/skills/`, code source, ou commit
- **Jamais** de `APP_SECRET` côté client — uniquement dans Edge Functions Supabase
- Token stocké uniquement via : Environnement Claude Code (Network secrets) ou `Deno.env.get()` en Edge Function
- Webhooks : toujours vérifier la signature `X-Hub-Signature-256` avant traitement
- Tokens de système (System User) : préférer aux tokens utilisateur pour les intégrations longue durée

### Vérification signature webhook

```typescript
// Edge Function Supabase
import { createHmac } from "node:crypto";

function verifyWebhook(body: string, signature: string, appSecret: string): boolean {
  const expected = "sha256=" + createHmac("sha256", appSecret).update(body).digest("hex");
  return expected === signature;
}

// Dans le handler :
const sig = req.headers.get("x-hub-signature-256") ?? "";
if (!verifyWebhook(rawBody, sig, Deno.env.get("META_APP_SECRET")!)) {
  return new Response("Unauthorized", { status: 401 });
}
```

---

## Checklist déploiement app Meta en production

- [ ] App passée en mode **Live** (pas Development)
- [ ] Vérification d'entreprise Meta complétée (Business Verification)
- [ ] Toutes les permissions soumises à révision Meta (si > pages propres)
- [ ] Politique de confidentialité URL renseignée dans l'app
- [ ] URL des conditions d'utilisation renseignée
- [ ] Webhook vérifié et actif
- [ ] System User Token généré (pas de token utilisateur personnel en prod)
- [ ] `APP_SECRET` stocké dans Supabase secrets uniquement

---

## Agents connexes

| Skill | Rôle |
|---|---|
| `/meta-movespot` | Contenu et posts pour @movespot_pub |
| `/youtube-movespot` | Vidéos YouTube/Shorts MoveSpot |
| `/prospection` | Scripts outbound Facebook, LinkedIn |
| `/bla-harden` | Sécurité agents LLM (webhooks, Edge Functions) |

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
