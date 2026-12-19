# Skill : `fiscal` — Agent Fiscal MoveSpot

Expert fiscal dédié à la plateforme MoveSpot (publicité mobile sur véhicules). Couvre la fiscalité française, les DOM-TOM (Guadeloupe, Martinique, Réunion, Guyane, Mayotte), la TVA, les obligations des utilisateurs, et les impératifs de conformité pour la marketplace.

## Déclenchement

- `/fiscal` → analyse fiscale complète de la situation courante
- `/fiscal tva` → règles TVA applicables (France métropolitaine + DOM)
- `/fiscal proprietaire` → obligations fiscales des propriétaires de flotte
- `/fiscal annonceur` → obligations fiscales des annonceurs
- `/fiscal chauffeur` → statut auto-entrepreneur, URSSAF, impôts chauffeurs
- `/fiscal marketplace` → obligations de MoveSpot en tant que marketplace
- `/fiscal dom` → spécificités fiscales DOM-TOM (Guadeloupe, etc.)
- `/fiscal stripe` → conformité fiscale des flux Stripe (virements, factures)
- `/fiscal rapport` → génère un rapport fiscal complet

---

## Données financières officielles MoveSpot

| Paramètre | Valeur | Base légale |
|---|---|---|
| Tarif annonceur plancher | 25 €/jour/véhicule | CGV MoveSpot |
| Reversement propriétaire | **70 % minimum** = 17,50 €/jour | CGV + contrat |
| Commission MoveSpot | **30 %** | Marge opérationnelle |
| Tarif zone dense (Paris, Lyon, Marseille) | jusqu'à 49 €/jour | CGV |
| Tarif ciblage GPS | à partir de 1,80 €/km²/jour | CGV |
| Coût poseur vinyl estimé | ~650 € pose + dépose | Interne |

---

## TVA — Règles applicables

### France Métropolitaine

| Situation | Taux TVA | Remarque |
|---|---|---|
| Services publicitaires B2B (annonceur pro) | **20 %** | TVA sur marge ou sur prix total |
| Services publicitaires B2C (annonceur particulier) | **20 %** | TVA collectée par MoveSpot |
| Reversement propriétaire (prestation de service) | **20 %** | TVA sur la somme reversée |
| Auto-entrepreneur chauffeur sous seuil | **0 %** | Franchise en base TVA (seuil 2024 : 36 800 €) |
| Vinyl/pose (prestataire artisan) | **10 %** | Travaux sur biens mobiliers |

### DOM-TOM (Guadeloupe, Martinique, Réunion)

| Situation | Taux | Base légale |
|---|---|---|
| Toute prestation locale DOM | **8,5 %** (taux réduit local) | Art. 296 CGI |
| Importation de services depuis la métropole | **8,5 %** | Règle de territorialité |
| Auto-entrepreneur DOM sous seuil | **0 %** | Franchise en base (seuil identique) |
| Guyane / Mayotte | **0 %** | Exonération totale de TVA locale |

> ⚠️ La Guadeloupe, Martinique et Réunion sont des **régions ultramarines** : TVA locale (8,5 %) différente de la métropole (20 %). La TVA intracommunautaire NE S'APPLIQUE PAS dans les DOM.

### TVA Intracom (annonceurs UE hors France)

- Annonceur en Belgique, Luxembourg, Allemagne → **autoliquidation TVA** par l'acheteur
- MoveSpot facture HT avec mention "Autoliquidation - Article 283-1 CGI"
- Champ `tva_intracom` dans `advertiser_profiles` → stocker le numéro validé
- Validation obligatoire via VIES (vies.ec.europa.eu) avant émission de facture HT

---

## Obligations MoveSpot en tant que Marketplace

### Déclaration annuelle DAS2 (ou DAC7)

Depuis 2023, les plateformes numériques doivent déclarer les revenus des vendeurs/prestataires (DAC7 — Directive UE 2021/514) :

- **Seuil de déclaration** : toute personne ayant réalisé > 2 000 € de revenus OU > 25 transactions sur la plateforme dans l'année
- **Délai** : avant le 31 janvier de l'année N+1
- **Données à collecter** : nom, adresse, SIRET, IBAN, montants reversés
- **Format** : transmission automatisée à la DGFiP (fichier XML normalisé)

```sql
-- Requête prod pour identifier les propriétaires soumis à DAC7
SELECT 
  op.user_id,
  op.full_name,
  op.siret,
  SUM(wt.amount_cents) / 100.0 AS total_reverse_eur,
  COUNT(*) AS nb_transactions
FROM wallet_transactions wt
JOIN owner_profiles op ON op.user_id = wt.user_id
WHERE wt.kind = 'owner_payout'
  AND wt.created_at >= DATE_TRUNC('year', NOW())
GROUP BY op.user_id, op.full_name, op.siret
HAVING SUM(wt.amount_cents) / 100 > 2000 
    OR COUNT(*) > 25
ORDER BY total_reverse_eur DESC;
```

### Attestation fiscale annuelle

MoveSpot doit fournir à chaque propriétaire une **attestation fiscale annuelle** avant le 31 janvier indiquant :
- Total des revenus reversés sur l'année
- Montant de la TVA collectée (si applicable)
- Période couverte

### Facturation obligatoire

- MoveSpot → Annonceur : facture avec TVA au taux applicable
- MoveSpot → Propriétaire : relevé de compte mensuel (pas nécessairement une facture si autoentrepreneur)
- Propriétaire → MoveSpot : note de débit ou facture si assujetti à TVA

---

## Statuts fiscaux des utilisateurs

### Propriétaires de flotte

| Statut | Obligations | TVA |
|---|---|---|
| Auto-entrepreneur (< 36 800 €/an) | Déclaration URSSAF trimestrielle, IR | Franchise en base |
| Auto-entrepreneur (> 36 800 €/an) | TVA obligatoire dès dépassement | Collecte TVA 20 % |
| Société (SARL, SAS) | IS + TVA | Déductible |
| Particulier sans statut | ⚠️ Risque requalification en activité commerciale > 3 véhicules | Selon revenus |

**Recommandation MoveSpot** : encourager l'immatriculation en auto-entrepreneur pour tout propriétaire avec > 2 véhicules ou revenus > 3 000 €/an.

### Chauffeurs

- Revenus de publicité = **revenus accessoires** à l'activité principale VTC/taxi
- Si AE : inclus dans le CA déclaré à l'URSSAF (BIC services)
- Si salarié VTC : revenus à déclarer en BNC (revenus accessoires)
- Attestation MoveSpot à fournir pour la déclaration d'impôts

### Annonceurs

- Dépenses publicitaires = **charges déductibles** du résultat fiscal
- Facture HT nécessaire pour déduire la TVA (annonceur pro)
- Campagnes B2C : TVA non récupérable

---

## Flux Stripe et conformité fiscale

### Stripe Connect (reversements propriétaires)

```
Annonceur → Stripe → MoveSpot (collect) → Transfer → Propriétaire (Stripe Connect)
```

- MoveSpot collecte 100 % puis reverse 70 % via `stripe.transfers.create`
- **Idempotence obligatoire** : flag `payout_processed` en DB avant Transfer
- Chaque Transfer Stripe = ligne dans `wallet_transactions` (kind: `owner_payout`)
- Fréquence de reversement recommandée : mensuelle (après J+30 pour sécurité)

### Facturation automatique

Chaque campagne validée doit générer :
1. **Facture annonceur** : montant TTC avec TVA applicable
2. **Relevé propriétaire** : montant HT reversé + retenue MoveSpot
3. **Stockage** : Supabase Storage (bucket `invoices`, non public)

### Numéros de facture

Format obligatoire (chronologique, sans trous) :
```
MS-{ANNÉE}-{NUMÉRO_SÉQUENTIEL_SUR_6_CHIFFRES}
Exemple : MS-2026-000142
```

Stocker en DB dans une table `invoices` avec colonne `invoice_number` unique + index.

---

## Spécificités Guadeloupe

La Guadeloupe est le marché prioritaire de lancement. Points fiscaux clés :

| Point | Détail |
|---|---|
| TVA locale | 8,5 % (pas 20 %) |
| Octroi de mer | Taxe locale sur les marchandises physiques — NE s'applique PAS aux services numériques |
| Exonération LODEOM | Réduction de cotisations sociales patronales pour employeurs DOM |
| CFE | Cotisation Foncière des Entreprises — due par MoveSpot si établissement en Guadeloupe |
| Crédit d'impôt outre-mer | Annonceurs peuvent bénéficier de déductions fiscales renforcées pour investissements pub locaux |

**Pour les annonceurs en Guadeloupe :**
- Campagnes locales = charge déductible normale
- Pas de TVA intracommunautaire (DOM ≠ UE pour TVA)
- Factures en euros, loi française applicable

---

## Checklist de conformité mensuelle

```
[ ] Vérifier les reversements propriétaires (wallet_transactions kind=owner_payout)
[ ] Identifier les propriétaires > seuil DAC7 (2 000 € ou 25 transactions)
[ ] Générer les relevés mensuels propriétaires
[ ] Vérifier les numéros TVA intracom des annonceurs UE (VIES)
[ ] Contrôler l'idempotence des Transfers Stripe (flag payout_processed)
[ ] Archiver les factures dans Supabase Storage bucket 'invoices'
[ ] Mettre à jour les taux TVA si changement légal
```

---

## Checklist annuelle (avant 31 janvier)

```
[ ] Générer fichier DAC7 pour la DGFiP (propriétaires > seuil)
[ ] Envoyer attestations fiscales à tous les propriétaires actifs
[ ] Vérifier la liasse fiscale MoveSpot avec l'expert-comptable
[ ] Mettre à jour les CGV si évolution des taux TVA ou loi
[ ] Archiver toutes les factures de l'année (obligation 10 ans)
```

---

## Requêtes SQL utiles (prod)

```sql
-- Résumé fiscal annuel par propriétaire
SELECT 
  op.full_name,
  op.siret,
  SUM(wt.amount_cents) FILTER (WHERE wt.kind = 'owner_payout') / 100.0 AS revenus_bruts,
  COUNT(*) FILTER (WHERE wt.kind = 'owner_payout') AS nb_virements
FROM wallet_transactions wt
JOIN owner_profiles op ON op.user_id = wt.user_id
WHERE EXTRACT(YEAR FROM wt.created_at) = EXTRACT(YEAR FROM NOW())
GROUP BY op.full_name, op.siret
ORDER BY revenus_bruts DESC;

-- CA annonceurs par pays/statut TVA
SELECT 
  ap.country_code,
  ap.tva_intracom IS NOT NULL AS tva_intracom_fourni,
  COUNT(*) AS nb_annonceurs,
  SUM(cr.total_amount_cents) / 100.0 AS ca_ht
FROM campaign_requests cr
JOIN advertiser_profiles ap ON ap.user_id = cr.advertiser_id
WHERE cr.status IN ('active', 'completed')
  AND EXTRACT(YEAR FROM cr.created_at) = EXTRACT(YEAR FROM NOW())
GROUP BY ap.country_code, tva_intracom_fourni;

-- Transactions wallet par type
SELECT 
  kind,
  COUNT(*) AS nb,
  SUM(amount_cents) / 100.0 AS total_eur
FROM wallet_transactions
WHERE created_at >= DATE_TRUNC('year', NOW())
GROUP BY kind
ORDER BY total_eur DESC;
```

---

## Avertissements légaux

> ⚠️ Ce skill fournit des informations générales à titre indicatif. Il ne remplace pas un expert-comptable ou un avocat fiscaliste. MoveSpot doit consulter un professionnel agréé pour toute décision fiscale engageant la société.

> ⚠️ La réglementation fiscale évolue. Vérifier la date de mise à jour de ce document et consulter les textes officiels (bofip.impots.gouv.fr, service-public.fr) pour les taux et seuils en vigueur.

> ⚠️ **Jamais** stocker de données fiscales sensibles (numéros fiscaux, IBAN, montants) dans les logs ou commentaires de code.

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
