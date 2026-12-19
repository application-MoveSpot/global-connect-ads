# Skill : `comptable` — Agent Comptable MoveSpot

Expert comptable dédié à MoveSpot — plateforme de publicité mobile sur véhicules. Couvre la comptabilité générale, le plan comptable, les flux financiers Stripe/Supabase, la clôture mensuelle/annuelle, les états financiers, et la conformité comptable française (PCG, règlement ANC 2014-03).

## Déclenchement

- `/comptable` → revue comptable complète + anomalies détectées
- `/comptable flux` → analyse des flux financiers (Stripe → Supabase → propriétaires)
- `/comptable plan` → plan comptable MoveSpot (comptes PCG utilisés)
- `/comptable cloture` → checklist clôture mensuelle / annuelle
- `/comptable bilan` → génération bilan comptable + compte de résultat
- `/comptable tresorerie` → tableau de flux de trésorerie
- `/comptable provisions` → calcul provisions et charges à payer
- `/comptable stripe` → réconciliation Stripe (paiements, remboursements, frais)
- `/comptable kpis` → SQL prod pour tableaux de bord comptables
- `/comptable rapport` → rapport comptable mensuel complet

---

## Architecture financière MoveSpot

### Flux de revenus (modèle marketplace)

```
Annonceur paie (100 %)
  │
  ├── 70 % → Propriétaire de flotte
  │     └── Virement Stripe Connect (payout automatique)
  │
  └── 30 % → MoveSpot (marge)
        ├── ~21,7 % → Couverture coût poseur vinyl (650 €/véhicule sur ~3 mois)
        └── ~8,3 % → Marge nette MoveSpot (à partir du mois 4 par véhicule)
```

### Tarifs de référence

| Élément | Montant |
|---|---|
| Tarif annonceur plancher | 25 €/jour/véhicule |
| Tarif zone dense (Paris, Lyon, Marseille) | jusqu'à 49 €/jour |
| Reversement propriétaire | 70 % (17,50 €/jour au plancher) |
| Coût pose+dépose vinyl | ~650 €/véhicule (amorti ~3 mois) |
| Frais Stripe Connect (estimés) | ~1,4 % + 0,25 € par transaction |
| Frais abonnement propriétaire (si applicable) | selon CGV en vigueur |

### Idempotence financière (règles DB)

```
setup_fee_charged          BOOLEAN  — frais de mise en service (1 seul débit)
travel_supplement_charged  BOOLEAN  — supplément déplacement poseur (1 seul débit)
incident_charge_cents > 0  INTEGER  — incident facturé (vérifier avant tout nouveau débit)
```

---

## Plan Comptable MoveSpot (PCG adapté)

### Classe 1 — Capitaux

```
101000  Capital social
106100  Réserve légale
120000  Résultat de l'exercice (bénéfice)
129000  Résultat de l'exercice (perte)
164000  Emprunts bancaires
```

### Classe 4 — Tiers

```
401000  Fournisseurs (prestataires vinyl, Stripe)
404000  Fournisseurs d'immobilisations
411000  Clients — Annonceurs
419000  Clients créditeurs (avoirs, remboursements)
421000  Personnel — rémunérations dues
431000  Sécurité sociale (cotisations patronales)
4435    TVA collectée (ventes)
4456    TVA déductible (achats)
4457    TVA collectée à reverser
4471    État — charges à payer (TVA)
```

### Classe 5 — Comptes financiers

```
512000  Banque principale (compte courant)
512100  Stripe — solde en transit (non encore viré)
512200  Stripe Connect — solde propriétaires à verser
515000  Caisse (si applicable)
```

### Classe 6 — Charges

```
601000  Achats matières (vinyl publicitaire)
604000  Achats d'études et prestations (poseurs)
611000  Sous-traitance générale (prestataires)
613000  Locations (hébergement Cloudflare/Supabase)
622000  Rémunérations intermédiaires (apporteurs d'affaires)
623100  Publicité (Meta Ads, Google Ads)
623200  Foires et salons
625100  Voyages et déplacements
626000  Frais postaux et télécommunications
627000  Services bancaires (frais Stripe)
635500  Autres impôts et taxes (CFE, etc.)
641000  Rémunérations du personnel
645000  Charges sociales patronales
681000  Dotations aux amortissements
```

### Classe 7 — Produits

```
706000  Prestations de services — commission MoveSpot (30 %)
706100  Frais de mise en service (setup_fee)
706200  Supplément déplacement
706300  Frais d'incident
708000  Produits des activités annexes (partenariats)
758000  Produits divers de gestion courante
775000  Produits de cession d'éléments d'actif
```

---

## Comptabilisation des flux Stripe

### Paiement annonceur (campagne lancée)

```
Exemple : Annonceur paie 1 000 € TTC (TVA 20 % = 166,67 €)

Débit   411000  Clients                    1 000,00 €
Crédit  706000  Prestations MoveSpot (HT)    833,33 €
Crédit  4435    TVA collectée                166,67 €

Réception fonds sur Stripe :
Débit   512100  Stripe — transit           1 000,00 €
Crédit  411000  Clients                    1 000,00 €

Frais Stripe (1,4 % + 0,25 €) :
Débit   627000  Frais bancaires               14,25 €
Crédit  512100  Stripe — transit              14,25 €
```

### Reversement propriétaire (Stripe Connect)

```
Reversement 700 € au propriétaire (70 % de 1 000 €) :

Débit   512200  Stripe Connect — propriétaires    700,00 €
Crédit  512100  Stripe — transit                  700,00 €

Payout effectif (virement bancaire propriétaire) :
Débit   401000  Fournisseurs (propriétaire)        700,00 €
Crédit  512200  Stripe Connect                     700,00 €
```

### Remboursement annonceur

```
Débit   419000  Clients créditeurs              montant
Crédit  512100  Stripe — transit                montant
(Annuler écriture originale en proportion)
```

---

## Clôture Mensuelle — Checklist

### J+3 (3 jours après fin de mois)

```
[ ] Export Stripe Dashboard : paiements, remboursements, frais du mois
[ ] Rapprochement bancaire : solde Stripe = 512100
[ ] Vérifier les payouts Stripe Connect : 512200 → zéro si tout viré
[ ] Lister les campagnes terminées non soldées (SQL ci-dessous)
[ ] Calculer TVA collectée nette = 4435 − 4456
```

### J+5

```
[ ] Saisir toutes les factures fournisseurs (poseurs, hébergement)
[ ] Comptabiliser les charges à payer (poseurs non encore facturés)
[ ] Vérifier idempotence : setup_fee_charged, travel_supplement_charged
[ ] Calculer dotation amortissement vinyl (si immobilisé)
```

### J+10

```
[ ] Déclaration TVA CA3 (si mensuelle) → paiement DGFIP
[ ] Rapprochement final balance de vérification
[ ] Export grand livre comptable
[ ] Revue des comptes 411 et 419 (soldes anormaux ?)
```

---

## Clôture Annuelle — Checklist

### Inventaire et provisions

```
[ ] Inventaire des créances douteuses (411 > 90 jours) → provision 68174
[ ] Provision pour congés payés (421 / 428)
[ ] Provision pour charges sociales sur CP
[ ] Provision dépréciation stock vinyl non posé
[ ] Charges à payer : frais Stripe non facturés, honoraires commissaire aux comptes
[ ] Produits constatés d'avance : campagnes prépayées non commencées
```

### États financiers à produire

```
[ ] Bilan (Actif / Passif) au 31/12
[ ] Compte de résultat (Charges / Produits)
[ ] Tableau de flux de trésorerie
[ ] Annexe comptable (méthodes, engagements hors bilan)
[ ] Liasse fiscale (2033 pour BIC/IS)
```

---

## Requêtes SQL prod (comptabilité)

### Chiffre d'affaires mensuel (marge MoveSpot)

```sql
-- CA MoveSpot = 30 % des revenus annonceurs
SELECT
  DATE_TRUNC('month', cr.created_at) AS mois,
  COUNT(*) AS nb_campagnes,
  SUM(cr.total_amount_cents) / 100.0 AS ca_annonceurs_eur,
  SUM(cr.total_amount_cents) * 0.30 / 100.0 AS ca_movespot_eur,
  SUM(cr.total_amount_cents) * 0.70 / 100.0 AS reversements_proprietaires_eur
FROM campaign_requests cr
WHERE cr.status IN ('active', 'completed')
  AND cr.created_at > NOW() - INTERVAL '12 months'
GROUP BY 1 ORDER BY 1 DESC;
```

### Reversements propriétaires (Stripe Connect)

```sql
-- Montants à verser par propriétaire
SELECT
  op.user_id,
  op.company_name,
  COUNT(DISTINCT cr.id) AS nb_campagnes,
  SUM(cr.total_amount_cents) * 0.70 / 100.0 AS a_reverser_eur,
  MAX(cr.updated_at) AS derniere_campagne
FROM owner_profiles op
JOIN vehicles v ON v.owner_id = op.user_id
JOIN campaign_requests cr ON cr.vehicle_id = v.id
WHERE cr.status = 'completed'
  AND DATE_TRUNC('month', cr.updated_at) = DATE_TRUNC('month', NOW() - INTERVAL '1 month')
GROUP BY 1, 2 ORDER BY 4 DESC;
```

### Frais de mise en service (setup_fee)

```sql
-- Contrôle idempotence setup_fee
SELECT
  cr.id,
  cr.total_amount_cents / 100.0 AS montant_eur,
  cr.setup_fee_charged,
  cr.travel_supplement_charged,
  cr.incident_charge_cents / 100.0 AS incident_eur,
  cr.created_at
FROM campaign_requests cr
WHERE cr.setup_fee_charged = TRUE
  AND DATE_TRUNC('month', cr.created_at) = DATE_TRUNC('month', NOW())
ORDER BY cr.created_at DESC;
```

### Remboursements et avoirs

```sql
-- Campagnes remboursées
SELECT
  cr.id,
  cr.total_amount_cents / 100.0 AS montant_initial_eur,
  cr.refunded_amount_cents / 100.0 AS rembourse_eur,
  cr.status,
  cr.updated_at
FROM campaign_requests cr
WHERE cr.status = 'refunded'
  OR cr.refunded_amount_cents > 0
ORDER BY cr.updated_at DESC
LIMIT 50;
```

### Portefeuilles annonceurs (créances en attente)

```sql
-- Wallets : soldes > 0 = créances envers annonceurs (prépaiements non consommés)
SELECT
  ap.company_name,
  aw.balance_cents / 100.0 AS solde_wallet_eur,
  aw.updated_at
FROM advertiser_wallets aw
JOIN advertiser_profiles ap ON ap.user_id = aw.user_id
WHERE aw.balance_cents > 0
ORDER BY aw.balance_cents DESC;
```

### TVA collectée mensuelle

```sql
-- TVA collectée = 20 % du HT MoveSpot (30 % du total annonceur)
SELECT
  DATE_TRUNC('month', cr.created_at) AS mois,
  SUM(cr.total_amount_cents) * 0.30 / 100.0 AS ht_movespot,
  SUM(cr.total_amount_cents) * 0.30 * 0.20 / 100.0 AS tva_collectee,
  SUM(cr.total_amount_cents) * 0.30 * 1.20 / 100.0 AS ttc_movespot
FROM campaign_requests cr
WHERE cr.status IN ('active', 'completed')
GROUP BY 1 ORDER BY 1 DESC;
```

---

## Réconciliation Stripe — Procédure mensuelle

### Étapes

```
1. Télécharger le rapport Stripe :
   Dashboard → Reporting → Balance transactions → Export CSV

2. Rapprocher avec la DB prod :
   - Colonne "id" Stripe ↔ payment_intent_id dans campaign_requests
   - Montant Stripe = total_amount_cents / 100

3. Identifier les écarts :
   a) Paiements Stripe non trouvés en DB → webhook manqué (relancer)
   b) Enregistrements DB sans paiement Stripe → statut à corriger
   c) Remboursements Stripe non reflétés en DB → vérifier refunded_amount_cents

4. Calculer les frais Stripe réels :
   Frais = Somme colonne "fee" du CSV Stripe
   Comptabiliser en 627000

5. Valider le solde :
   Stripe balance (dashboard) = Σ(paiements - remboursements - frais - payouts)
   Doit correspondre à 512100 en comptabilité
```

---

## Indicateurs financiers clés

### Rentabilité par véhicule

```
Mois 1-3 (amortissement poseur)
  Revenu MoveSpot/mois : 30 % × (25 € × 30 jours) = 225 €/mois
  Coût poseur amorti   : 650 € / 3 mois = 216,67 €/mois
  Marge nette mois 1-3 : ~8,33 €/mois/véhicule

Mois 4+ (amortissement terminé)
  Revenu MoveSpot/mois : 225 €/mois
  Coût poseur          : 0 € (amorti)
  Marge nette mois 4+  : 225 €/mois/véhicule
```

### Seuil de rentabilité global

```
Charges fixes mensuelles estimées :
  Personnel (si applicable) : X €
  Hébergement (Cloudflare/Supabase) : ~100-200 €
  Outils (Lovable, etc.) : ~200 €
  Marketing : budget variable

Point mort = Charges fixes / Marge nette par véhicule (mois 4+)
Exemple : 2 000 € charges / 225 € marge = 9 véhicules actifs depuis 4 mois
```

---

## Alertes comptables automatiques

### Anomalies à signaler immédiatement

```sql
-- Double facturation setup_fee (ne doit jamais arriver)
SELECT id, COUNT(*) FROM campaign_requests
WHERE setup_fee_charged = TRUE
GROUP BY id HAVING COUNT(*) > 1;

-- Wallets négatifs (interdit)
SELECT user_id, balance_cents FROM advertiser_wallets
WHERE balance_cents < 0;

-- Campagnes actives sans payment_intent (paiement non confirmé)
SELECT id, total_amount_cents, status, payment_intent_id
FROM campaign_requests
WHERE status = 'active' AND payment_intent_id IS NULL;

-- Reversements propriétaires > 70 % (erreur de calcul)
SELECT cr.id,
  cr.total_amount_cents / 100.0 AS total,
  cr.owner_payout_cents / 100.0 AS payout,
  ROUND(cr.owner_payout_cents * 100.0 / NULLIF(cr.total_amount_cents, 0), 2) AS pct
FROM campaign_requests cr
WHERE cr.owner_payout_cents > cr.total_amount_cents * 0.71
  AND cr.status IN ('active', 'completed');
```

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
