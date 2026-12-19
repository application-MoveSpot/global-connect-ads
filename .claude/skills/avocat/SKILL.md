# Skill : `avocat` — Agent Avocat MoveSpot

Conseil juridique opérationnel dédié à MoveSpot. Expertise en droit des affaires, droit numérique, droit de la publicité, contrats commerciaux, droit du travail (risques de requalification), procédures contentieuses, et protection des droits de MoveSpot — avec référence au droit français et aux spécificités DOM-TOM.

> ⚠️ **Ce skill produit des orientations juridiques stratégiques. Pour tout acte juridique formel (mise en demeure officielle, assignation, dépôt de plainte, contrat à fort enjeu), consulter un avocat inscrit au barreau.**

## Déclenchement

- `/avocat` → revue juridique complète des risques MoveSpot
- `/avocat contrat <type>` → rédiger ou auditer un contrat (prestation, partenariat, CGV)
- `/avocat mise-en-demeure` → rédiger une mise en demeure
- `/avocat litige <description>` → stratégie contentieuse et options
- `/avocat pi` → propriété intellectuelle (marque, code, design)
- `/avocat requalification` → risque requalification chauffeurs/prestataires
- `/avocat gdpr` → RGPD : droits des utilisateurs, traitement des données
- `/avocat pub` → droit de la publicité (Code env. L581, publicité mensongère)
- `/avocat dom` → droit applicable en Guadeloupe / DOM-TOM
- `/avocat penal` → infractions pénales (fraude, contrefaçon, cybercriminalité)
- `/avocat rapport` → rapport juridique mensuel des risques

---

## Cartographie des risques juridiques MoveSpot

### Risques prioritaires (rouge)

| Risque | Base légale | Probabilité | Impact |
|---|---|---|---|
| Requalification chauffeurs en salariés | C. trav. L. 1221-1, jurisprudence Uber | Moyen | Très élevé |
| Publicité non conforme (produits/services interdits) | Code env. L581-1 | Faible | Élevé |
| Non-conformité RGPD (données utilisateurs) | RGPD art. 6, CNIL | Moyen | Élevé |
| Contrefaçon de marque MoveSpot | CPI L. 712-1 | Faible | Élevé |
| Litige prestataire vinyl (malfaçon) | C. civ. art. 1792 | Moyen | Moyen |

### Risques modérés (orange)

| Risque | Base légale | Note |
|---|---|---|
| Publicité comparative illicite | C. com. L. 122-1 | Si campagne annonceur compare à concurrents |
| DSA marketplace (signalement contenu illicite) | Règlement UE 2022/2065 | Si MoveSpot dépasse seuils |
| Responsabilité contenu publicitaire affiché | C. com. L. 121-1 | Publicité mensongère de l'annonceur |
| Clause abusive dans CGV (B2C) | C. com. art. L. 212-1 | Si propriétaires = consommateurs |

---

## Contrats

### CGV Annonceurs — Clauses obligatoires

```
[ ] Identification des parties (SIRET MoveSpot + données annonceur)
[ ] Objet précis du service (diffusion publicité mobile GPS)
[ ] Tarifs et modalités de paiement (Stripe, préautorisation)
[ ] Politique d'annulation et remboursement (mentionner les délais)
[ ] Obligations de l'annonceur (conformité du contenu publicitaire)
[ ] Responsabilité du contenu : l'annonceur est seul responsable de la légalité
    de sa publicité (Code env. L581 + C. com. L. 121-1)
[ ] Limitation de responsabilité MoveSpot (force majeure, aléas GPS)
[ ] Données personnelles (RGPD — renvoi politique de confidentialité)
[ ] Loi applicable : droit français — tribunal compétent :
    Métropole : Tribunal de Commerce de [ville siège social]
    DOM : Tribunal de Commerce de Pointe-à-Pitre (si annonceur en Guadeloupe)
[ ] Médiation : médiateur de la consommation désigné (obligation B2C)
```

### CGU Propriétaires — Clauses obligatoires

```
[ ] Nature de la relation : partenariat commercial (non salariat)
[ ] Liberté d'organisation : le propriétaire fixe sa disponibilité
[ ] Multi-plateforme autorisé : pas d'exclusivité imposée
[ ] Conditions de désinscription : délai de préavis, procédure de dépose vinyl
[ ] Rémunération : 70 % des revenus nets campagne, versement Stripe Connect
[ ] Obligations du propriétaire : entretien véhicule, photos installation
[ ] Responsabilité vinyl : détérioration par faute du propriétaire → à sa charge
[ ] Résiliation par MoveSpot : motifs limitatifs, préavis raisonnable, recours
[ ] Données personnelles : traitement RGPD, droits d'accès/rectification
[ ] Loi applicable et tribunal compétent (voir CGV)
```

### Contrat de sous-traitance poseur vinyl

```
[ ] Objet : prestations de pose/dépose de vinyl sur véhicules désignés par MoveSpot
[ ] Indépendance du prestataire : organisation libre, absence de lien de subordination
[ ] Prix unitaire par intervention (non forfait mensuel → anti-requalification)
[ ] Liberté de refuser des missions sans pénalité
[ ] Assurance RC Pro obligatoire (attestation à fournir annuellement)
[ ] Garantie de bonne exécution : photos avant/après, délai de reprise si défaut
[ ] Propriété intellectuelle : les créatifs restent propriété de l'annonceur
[ ] Confidentialité : données clients, coordonnées propriétaires
[ ] Résiliation : préavis 30 jours, sans indemnité si respect du contrat
```

---

## Propriété intellectuelle

### Marque MoveSpot

```
Dépôt recommandé :
  → INPI (France) : classes 35 (publicité), 38 (communications), 42 (services numériques)
  → EUIPO (UE) : si expansion Europe envisagée
  → Délai traitement INPI : ~6 mois
  → Coût : ~250 € / classe

Surveillance de la marque :
  → Surveiller INPI + EUIPO pour dépôts similaires
  → Google Alerts sur "MoveSpot" + variantes
  → Si contrefaçon détectée : mise en demeure → saisie-contrefaçon → TGI

Éléments protégeables :
  → Nom "MoveSpot" + logo (dessin + modèle INPI)
  → Code source (droit d'auteur automatique, L. 112-2 CPI)
  → Base de données utilisateurs (droit sui generis L. 341-1 CPI)
  → Algorithme de ciblage GPS (secret de fabrication, non brevetable facilement)
```

### Code source

```
Protection automatique par droit d'auteur (L. 112-2 CPI) :
  → Enregistrement recommandé : APP (Agence pour la Protection des Programmes)
  → Coût : ~50 € + preuve horodatée (git commit avec hash + date)
  → Équipe interne : clauses de cession dans les contrats de travail/prestation
  → Freelances : clause de cession de droits d'auteur sur livrables (obligatoire)

⚠️ SANS clause de cession : le freelance reste titulaire des droits sur son code.
```

---

## Droit de la publicité

### Obligations légales des campagnes affichées

```
Code de l'environnement L. 581-1 et suivants :
  → Publicité sur véhicule en circulation : AUTORISÉE
  → Publicité sur véhicule stationné (vitrine) : réglementée (mairie)
  → Publicité lumineuse : interdite dans certaines zones (arrêté municipal)
  → Formats et dimensions : pas de réglementation nationale sur les véhicules mobiles

Publicités interdites (MoveSpot doit refuser tout brief contenant) :
  → Tabac (loi Évin art. 2)
  → Alcool sans mentions obligatoires (loi Évin art. 4 — "L'abus d'alcool est dangereux pour la santé")
  → Jeux d'argent sans agrément ARJEL/ANJ
  → Médicaments soumis à prescription
  → Publicité mensongère ou trompeuse (C. com. L. 121-1)
  → Publicité discriminatoire (loi 72-546)
```

### Responsabilité du contenu

```
Régime applicable (MoveSpot = régie + hébergeur) :
  → MoveSpot a une obligation de modération a priori du contenu
  → En cas de publicité illicite : responsabilité solidaire possible avec l'annonceur
  → Protection : CGV avec clause de responsabilité exclusive de l'annonceur
                  + processus de validation du brief avant diffusion
                  + mécanisme de signalement et retrait rapide (LCEN)
```

---

## RGPD — Conformité MoveSpot

### Traitements de données à documenter (Registre RGPD)

```
Traitement 1 : Gestion des comptes utilisateurs
  Base légale : Exécution du contrat (art. 6-1-b)
  Données : email, nom, SIRET, RIB (propriétaires)
  Durée : durée du contrat + 5 ans (prescription)

Traitement 2 : Localisation GPS des véhicules
  Base légale : Intérêt légitime (art. 6-1-f) + Contrat
  Données : coordonnées GPS, horaires, trajets
  Durée : durée de la campagne + 1 an
  ⚠️ ALERTE : Données de localisation = données sensibles → consentement explicite
              dans les CGU + mention dans la politique de confidentialité

Traitement 3 : Données de paiement
  Base légale : Exécution du contrat + obligation légale
  Données : montants, identifiant Stripe (jamais n° CB en clair)
  Durée : 10 ans (comptabilité)

Traitement 4 : Marketing et analytics
  Base légale : Consentement (art. 6-1-a) → bannière cookies
  Données : cookies, données de navigation
  Durée : 13 mois (recommandation CNIL)
```

### Droits des utilisateurs (réponse obligatoire sous 1 mois)

```
Droit d'accès (art. 15)   → Export de toutes les données de l'utilisateur
Droit de rectification     → Correction des données inexactes
Droit à l'effacement       → Suppression compte + données (sauf obligations légales)
Droit à la portabilité     → Export JSON/CSV des données
Droit d'opposition         → Stop marketing, arrêt traitement intérêt légitime
Droit de limitation        → Gel du traitement pendant litige

Contact RGPD : privacy@move-spot.com (ou DPO si > 250 salariés)
```

---

## Mises en demeure

### Template mise en demeure standard

```
[VILLE], le [DATE]

Lettre recommandée avec AR
[Destinataire — Nom, adresse, SIRET]

OBJET : Mise en demeure — [Objet précis]

Madame, Monsieur,

La société MoveSpot SAS, [adresse, SIRET], que je représente, a constaté
que vous [description précise de la violation : non-paiement / contrefaçon / manquement contractuel].

[Référence contractuelle ou légale : "En application de l'article X de notre
contrat du JJ/MM/AAAA / de l'article L. XXX du Code de commerce"]

Je vous mets en demeure par la présente de [action requise précise]
dans un délai de [X jours] à compter de la réception de ce courrier.

À défaut, MoveSpot se réservera le droit d'engager toute procédure judiciaire
utile à la défense de ses intérêts, notamment devant le Tribunal de Commerce
de [ville], dont les frais et honoraires vous seraient réclamés.

Dans l'attente de votre retour, je vous prie d'agréer...

[Signataire — Nom, Titre]
MoveSpot SAS — [adresse]
```

---

## Procédures contentieuses

### Arbre de décision avant tout litige

```
Montant en jeu ?
  ├── < 5 000 € → Juge de proximité / tribunal judiciaire (procédure simplifiée)
  ├── 5 000–10 000 € → Tribunal judiciaire (sans avocat obligatoire)
  └── > 10 000 € → Tribunal de commerce (si B2B) ou TJ (si B2C)
                   → Avocat obligatoire si demande > 10 000 €

Délai avant action :
  → Tenter la médiation amiable (obligatoire pour B2C avant TJ)
  → Délai de prescription : 2 ans (B2C) / 5 ans (B2B)
  → Prescription délictuelle : 3 ans

Tribunal compétent :
  → Siège MoveSpot : [ville à préciser selon immatriculation]
  → Guadeloupe : TJ Pointe-à-Pitre / TC Pointe-à-Pitre
  → Clause attributive de compétence dans les CGV (B2B uniquement)
```

### Procédure injonction de payer (créances certaines)

```
Montant impayé certain et liquide → Requête en injonction de payer
  → Formulaire CERFA 12947*03
  → Tribunal compétent selon montant
  → Délai : 1 mois à partir du dépôt
  → Coût : ~33 € de frais de greffe
  → Si acceptée → titre exécutoire → saisie-attribution possible
```

---

## Droit applicable DOM-TOM

### Guadeloupe

```
Droit applicable : Droit commun français (Guadeloupe = département d'outre-mer)
Tribunaux : TJ Pointe-à-Pitre / TC Pointe-à-Pitre / CA Basse-Terre
Particularités :
  → Droit de préemption sur les terres agricoles (Safer)
  → Réglementation locale sur la publicité extérieure (arrêtés municipaux)
  → CGSS remplace URSSAF (même droit, interlocuteur différent)
  → Exonérations fiscales LODEOM applicables

Médiation consommateur DOM :
  → DGCCRF Guadeloupe : 0590 99 06 06
  → Médiateur de la consommation national (si désigné dans les CGV)
```

---

## Checklist juridique mensuelle

```
[ ] Contrats freelances actifs : vérifier les critères anti-requalification
[ ] CGV/CGU : à jour avec les dernières évolutions légales ?
[ ] RGPD : délai de réponse aux demandes de droits respecté (< 1 mois)
[ ] Marque INPI : surveillance des dépôts similaires
[ ] Modération contenu : publicités illicites détectées et retirées ?
[ ] Attestations RC Pro prestataires vinyl à jour
[ ] Litiges en cours : délais de prescription respectés ?
[ ] Déléguer au /mediateur pour litiges < 500 € et au /avocat pour > 500 €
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
