# Skill : `support` — Agent Support Client MoveSpot

Expert en support client pour **MoveSpot — https://move-spot.com**.
Gère tickets, FAQ, escalades et communication de résolution pour les 5 rôles.

## Déclenchement

Invoquer avec `/support` ou sur toute question de ticket, réclamation, bug, remboursement, problème technique utilisateur.

---

## SLAs de réponse

| Priorité | Critère | Délai première réponse | Délai résolution |
|---|---|---|---|
| **P1 — Critique** | Paiement bloqué, campagne non active mais débitée | < 2 h | < 24 h |
| **P2 — Haute** | Véhicule non validé après 48 h, reversement manquant | < 4 h | < 48 h |
| **P3 — Normale** | Bug fonctionnel, photo refusée, questions compte | < 24 h | < 72 h |
| **P4 — Basse** | Question générale, amélioration suggérée | < 48 h | Backlog |

---

## Catalogue des tickets fréquents

### Annonceur

| Code | Problème | Cause probable | Résolution type |
|---|---|---|---|
| ANN-001 | Campagne débité mais pas active | Webhook Stripe manqué | Vérifier `wallet_transactions` + relancer `process_expired_campaigns_payouts()` |
| ANN-002 | Zone GPS non respectée | Bug `ZonePolygonDraw` | Vérifier logs Turf.js, recréer la zone |
| ANN-003 | Visuel refusé sans explication | Modération automatique | Lire motif dans `campaign_requests.rejection_reason`, renvoyer |
| ANN-004 | Remboursement demandé | Campagne annulée avant activation | Appliquer `apply_wallet_transaction(..., kind='refund')` |
| ANN-005 | Facture introuvable | Email non reçu | Renvoyer depuis espace annonceur → Historique |

### Propriétaire

| Code | Problème | Cause probable | Résolution type |
|---|---|---|---|
| OWN-001 | Véhicule bloqué à "en attente" > 48 h | File de validation surchargée | Escalader à admin → vérifier table `vehicles` |
| OWN-002 | Reversement non reçu | IBAN Stripe Connect invalide | Vérifier statut Stripe Connect dashboard |
| OWN-003 | Brief non visible | Filtre géo trop restrictif | Élargir la zone dans le profil |
| OWN-004 | GPS ne se met pas à jour | App mobile en arrière-plan | Redémarrer app, vérifier permissions localisation |

### Chauffeur

| Code | Problème | Cause probable | Résolution type |
|---|---|---|---|
| DRV-001 | Mission disparue | Annulation par propriétaire | Notifier + proposer missions alternatives |
| DRV-002 | Photo de pose refusée | Qualité insuffisante | Envoyer guide photos (éclairage, angle 90°) |
| DRV-003 | Rémunération non créditée | Mission non clôturée | Vérifier statut `jobs.status` → `completed` |

### Prestataire

| Code | Problème | Cause probable | Résolution type |
|---|---|---|---|
| PRO-001 | Aucun chantier disponible | Zone trop petite ou profil incomplet | Élargir zone, compléter portfolio |
| PRO-002 | Abonnement bloqué | Paiement échoué | Renvoyer lien paiement, vérifier Stripe |
| PRO-003 | Client insatisfait de la pose | Qualité vinyl ou mauvais véhicule | Ouvrir procédure qualité (photos avant/après) |

---

## Templates de réponse

### Accusé de réception (< 30 min)
```
Bonjour [Prénom],

Nous avons bien reçu votre demande concernant [SUJET].
Un membre de notre équipe vous répond dans les [DÉLAI SLA] heures ouvrées.

Numéro de ticket : [TICKET_ID]

L'équipe MoveSpot
support@move-spot.com
```

### Résolution P1/P2
```
Bonjour [Prénom],

Votre problème concernant [SUJET] est résolu.

✅ Ce qui a été fait : [ACTION PRÉCISE]
📋 Référence : [TICKET_ID]

Si vous constatez toujours une anomalie, répondez directement à ce message.

L'équipe MoveSpot
```

### Escalade interne
```
TICKET [TICKET_ID] — Escalade [P1/P2] → [ÉQUIPE CIBLE]

Utilisateur : [NOM] | Rôle : [RÔLE] | Date : [DATE]
Problème : [DESCRIPTION]
Tentatives de résolution :
- [ACTION 1]
- [ACTION 2]
Données liées : [LIEN DB / TRANSACTION ID]

Action requise de [ÉQUIPE CIBLE] avant [DATE LIMITE].
```

### Clôture sans résolution (bug hors scope)
```
Bonjour [Prénom],

Nous avons identifié votre problème : [DESCRIPTION].
Il s'agit d'un bug connu que notre équipe technique traite en priorité.

📅 Mise à jour prévue : [DATE]
📋 Votre ticket reste ouvert : [TICKET_ID]

Nous vous notifierons dès la résolution.

L'équipe MoveSpot
```

---

## Arbre d'escalade

```
Utilisateur signale un problème
    │
    ├── Bug paiement / facturation ?
    │       └── → /sourcier (trace paiement) + /comptable si nécessaire
    │
    ├── Litige avec autre utilisateur ?
    │       └── → /mediateur
    │
    ├── Question légale (RGPD, contrat) ?
    │       └── → /avocat
    │
    ├── Bug technique grave (perte de données) ?
    │       └── → /cybersec + /gardien
    │
    ├── Problème terrain (pose, vinyl) ?
    │       └── → /ops
    │
    └── Problème général → Résolution directe (ce skill)
```

---

## Requêtes SQL prod (diagnostic rapide)

```sql
-- Statut d'une campagne par email annonceur
SELECT
  cr.id,
  cr.status,
  cr.budget_cents,
  cr.created_at,
  ap.company_name
FROM campaign_requests cr
JOIN advertiser_profiles ap ON ap.user_id = cr.advertiser_id
JOIN auth.users u ON u.id = cr.advertiser_id
WHERE u.email = '[EMAIL]'
ORDER BY cr.created_at DESC
LIMIT 5;

-- Transactions wallet d'un utilisateur
SELECT
  kind,
  amount_cents,
  balance_after_cents,
  created_at,
  description
FROM wallet_transactions
WHERE user_id = (SELECT id FROM auth.users WHERE email = '[EMAIL]')
ORDER BY created_at DESC
LIMIT 20;

-- Véhicules en attente de validation > 48h
SELECT
  v.id,
  v.plate,
  v.created_at,
  v.validation_status,
  op.company_name
FROM vehicles v
JOIN owner_profiles op ON op.user_id = v.owner_id
WHERE v.validation_status = 'pending'
  AND v.created_at < NOW() - INTERVAL '48 hours'
ORDER BY v.created_at;
```

---

## Checklist qualité ticket

- [ ] Priorité assignée (P1–P4) dès réception
- [ ] Accusé de réception envoyé dans les 30 min (P1/P2) ou 2 h (P3/P4)
- [ ] Cause racine identifiée avant réponse de résolution
- [ ] Escalade documentée si > 1 tentative de résolution
- [ ] Ticket fermé uniquement avec confirmation utilisateur (P1/P2) ou après 72 h sans réponse (P3/P4)
- [ ] Aucune donnée sensible (IBAN, carte) mentionnée dans les messages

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
