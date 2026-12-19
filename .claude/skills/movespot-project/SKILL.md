# Skill : movespot-project — Contexte Projet MoveSpot

Charge le contexte critique du projet MoveSpot pour toute session Claude Code.
Invoquer avec `/movespot-project` ou automatiquement via le hook de démarrage.

---

## 🔑 Identifiants Projet (NE JAMAIS CONFONDRE)

| Élément | Valeur | Usage |
|---|---|---|
| **Lovable Project ID** | `6602bfc2-6e2e-40ba-b6c6-422637ac09e4` | `mcp__Lovable__query_database`, `deploy_project`, etc. |
| **DB PRODUCTION** (Lovable Cloud) | `phononlhfyljhhhvlmrm` | Toute requête SQL prod via `mcp__Lovable__query_database` |
| **DB DEV/TEST** (Supabase MCP) | `kbloaebbwgzudtkrvulp` | `mcp__Supabase__*` uniquement — PAS la prod live |
| **URL prod** | `https://move-spot.com` | Site en ligne |
| **URL preview** | `https://id-preview--6602bfc2-6e2e-40ba-b6c6-422637ac09e4.lovable.app` | Preview Lovable |
| **Branche dev** | `claude/new-session-lbpihv` | Toujours développer ici, jamais pusher sur `main` |

---

## ⚠️ Règles anti-confusion DB

- **`mcp__Lovable__query_database`** → toujours project_id `6602bfc2-...` → touche `phononlhfyljhhhvlmrm`
- **`mcp__Supabase__execute_sql`** → touche `kbloaebbwgzudtkrvulp` (dev/test, PAS la prod)
- **`VITE_SUPABASE_URL`** dans `.env` = `https://phononlhfyljhhhvlmrm.supabase.co` ← confirme que la prod utilise Lovable Cloud
- Ne jamais appliquer de migrations Supabase MCP en pensant qu'elles vont en prod

---

## Architecture prod (Lovable Cloud)

```
move-spot.com
  └── Lovable Cloud Hosting
        └── Supabase DB : phononlhfyljhhhvlmrm  ← PROD
              ├── Tables principales : campaign_requests, vehicles, advertiser_profiles, ...
              ├── Schéma : PAS de campaigns/campaign_allocations (c'est la dev DB)
              └── Migrations : Drizzle (drizzle/migrations/) — DDL via query_database non tracé
```

---

## Workflow GitHub (obligatoire)

1. Éditer localement sur `claude/new-session-lbpihv`
2. Commit + push
3. PR vers `main` → merge → Lovable déploie automatiquement
4. **Jamais** `mcp__Lovable__send_message` pour modifier du code (zéro crédit)

---

## Fonctions SQL appliquées sur prod (phononlhfyljhhhvlmrm)

| Fonction | Description |
|---|---|
| `process_expired_campaigns_payouts()` | Clôture campagnes expirées (utilise `campaign_requests`) |
| `credit_advertiser_referral(uuid)` | Crédite parrainage annonceur (wallet + status) |
| `apply_wallet_transaction(...)` | Crédite/débite portefeuille (kind autorisés : topup, campaign_debit, refund, admin_adjustment, referral_credit) |
| `check_is_admin()` | Vérifie rôle admin |

---

## Mentions légales — obligatoires pour tous les agents

| Élément | Valeur officielle |
|---|---|
| Mention courte (pied de page, e-mail, PDF, deck, vidéo, publication, facture, contrat) | `MoveSpot EI · SIREN 804 671 444 · Baie-Mahault` |
| Forme juridique | Entrepreneur individuel (EI), nom commercial MoveSpot. Jamais « société », « SAS », « SASU » ni « salariés » pour décrire MoveSpot |
| TVA | MoveSpot ne facture pas de TVA (franchise en base) : « TVA non applicable, art. 293 B du CGI », obligatoire sur les factures |
| Texte complet (éditeur, SIRET, adresse, directeur de publication, contact, hébergeurs) | Page publique `/mentions-legales` = `src/routes/mentions-legales.tsx`. Seule source : ne jamais la recopier de mémoire |

1. Tout contenu destiné au public porte la mention courte et renvoie vers `/mentions-legales`.
2. Ne jamais inventer, modifier ni omettre une mention. Information absente : `[À CONFIRMER]`.
3. Changer une mention (forme, adresse, SIRET, TVA) est une décision du fondateur : proposer, ne pas appliquer.
4. N'afficher que ce qui figure déjà sur la page publique ; aucune autre donnée personnelle du fondateur.
5. Contrôle avant publication : `/garde-fou` (domaine 9).

---

## RGPD — obligatoire pour tous les agents

| Règle | Application |
|---|---|
| Source unique | Page publique `/confidentialite` = `src/routes/confidentialite.tsx` (finalités, durées, sous-traitants, droits, CNIL). Ne jamais la recopier de mémoire |
| Minimisation | Ne lire, produire ou conserver que le strict nécessaire ; aucune donnée personnelle réelle dans un commit, une PR, un log ou un livrable public |
| Masquage | E-mail : 3 premiers caractères + `***@` + domaine ; jamais de téléphone, plaque, IBAN ni pièce d'identité en clair |
| IA et tiers | Aucune donnée personnelle envoyée à un tiers ou à un LLM sans `sanitizePII()` ; aucune donnée client pour entraîner un modèle |
| Prospection | Coordonnées professionnelles publiques uniquement, source indiquée, désinscription immédiate |
| Droits | Accès, rectification, effacement, portabilité, opposition : renvoyer vers `/confidentialite` et `/suppression-compte` |
| Violation | Fuite suspectée : prévenir aussitôt le fondateur (notification CNIL sous 72 h = sa décision) |

Information absente (durée, destinataire, contact) : `[À CONFIRMER]`. Contrôle avant publication : `/garde-fou`.

## Checklist démarrage session

- [ ] Confirmer branche : `git branch` → doit être `claude/new-session-lbpihv`
- [ ] Pour toute requête SQL prod : utiliser `mcp__Lovable__query_database` avec project_id `6602bfc2-...`
- [ ] Pour explorer le code : lire les fichiers locaux (repo cloné)
- [ ] Pour déployer : PR → merge → Lovable déploie
