# Skill : `growth` — Agent Growth MoveSpot

Expert en growth hacking et acquisition pour **MoveSpot — https://move-spot.com**.
Couvre l'ensemble du funnel AARRR : Acquisition → Activation → Rétention → Referral → Revenue.

## Déclenchement

Invoquer avec `/growth` ou sur toute question d'acquisition, conversion, rétention, referral, A/B test, viral loop, funnel, ou croissance utilisateurs.

---

## Données officielles (ne jamais inventer)

| Donnée | Valeur |
|---|---|
| Tarif annonceur plancher | **25 €/jour/véhicule** |
| Reversement propriétaire | **70 % minimum** |
| Essai gratuit propriétaire | **14 jours** |
| Ciblage GPS | à partir de **1,80 €/km²/jour** |
| Pic zone dense | jusqu'à **49 €/jour/véhicule** |
| Commission partenaire | **70 %** de la commission MoveSpot |
| URL prod | **https://move-spot.com** |

---

## Framework AARRR — MoveSpot

### A — Acquisition

#### Canaux par segment (priorisés par CAC estimé)

| Segment | Canal #1 | Canal #2 | Canal #3 | CAC cible |
|---|---|---|---|---|
| **Propriétaires** | Facebook/Instagram (géo-ciblé) | WhatsApp Business (Guadeloupe) | Bouche-à-oreille chauffeurs | < 15 € |
| **Annonceurs PME** | Google Ads "publicité locale" | LinkedIn (décideurs locaux) | Démarchage direct (fichier SIRET) | < 80 € |
| **Annonceurs événements** | Instagram Reels | TikTok | Email campagne saisonnière | < 40 € |
| **Partenaires** | LinkedIn outreach | Email B2B ciblé | Recommandation réseau | < 30 € |

#### Mots-clés Google Ads prioritaires

```
Exact match  : [publicité sur véhicule] [publicité mobile guadeloupe]
Phrase match : "gagner argent voiture" "monétiser taxi"
Large match  : publicité géolocalisée PME, covering vinyl véhicule
Négatif      : -gratuit -emploi -formation -vente voiture
```

#### Landing pages à A/B tester

| Variante | Hypothèse | Métrique |
|---|---|---|
| Titre "49 €/jour" vs "jusqu'à 49 €/jour" | Spécificité > ambiguïté | CTR → inscription |
| CTA "Essai gratuit 14 jours" vs "Commencer gratuitement" | Durée rassure | Conv. inscription |
| Formulaire 2 champs vs 5 champs | Friction réduite → +conv. | Taux complétion |
| Social proof (nb véhicules) vs garantie (70% reversés) | Preuve sociale vs promesse | Conv. propriétaire |
| Hero vidéo vs hero photo véhicule | Vidéo explique mieux | Bounce rate |

---

### A — Activation (1er moment de valeur)

**Définition "activé" par rôle :**

| Rôle | Évènement d'activation | Délai cible |
|---|---|---|
| Propriétaire | 1 véhicule validé + 1 brief accepté | < J+3 |
| Annonceur | 1 campagne créée + budget crédité | < J+1 |
| Chauffeur | 1ère mission acceptée | < J+5 |
| Prestataire | Profil complet + 1ère intervention | < J+7 |

**Séquence email d'activation (propriétaire) :**

```
J+0 : Email bienvenue → "Votre essai 14 jours a commencé"
      CTA : Ajouter mon premier véhicule

J+1 : Si véhicule non ajouté → Rappel "Ajoutez votre véhicule en 2 min"
      CTA : Guide étape par étape (GIF animé)

J+2 : Si véhicule ajouté mais non validé → "Validation en cours (< 48h)"
      Social proof : "X propriétaires ont rejoint MoveSpot ce mois"

J+3 : Si validé mais aucun brief accepté → "3 briefs disponibles dans votre zone"
      CTA : Voir les briefs

J+7 : Si inactif → "Votre essai expire dans 7 jours"
      CTA : Activer maintenant + témoignage propriétaire similaire

J+14 : Fin essai → Offre de conversion ou prolongation conditionnelle
```

---

### R — Rétention

#### Cohortes à surveiller

| Cohorte | Définition | Alerte si |
|---|---|---|
| Propriétaires actifs M1 | % encore actifs à M+1 | < 60 % |
| Annonceurs récurrents | % ayant lancé ≥ 2 campagnes | < 30 % |
| Chauffeurs réguliers | % avec ≥ 2 missions/mois | < 40 % |

#### Triggers de rétention

| Signal | Action automatique |
|---|---|
| Propriétaire sans brief depuis 14 j | Email "Nouveaux briefs dans votre zone" |
| Annonceur campagne terminée | Email "Relancez votre campagne - votre zone est disponible" |
| Véhicule GPS inactif 7 j | Notification app / email alerte |
| Wallet annonceur > 0 et aucune campagne active | Email "Vous avez X€ disponibles" |

---

### R — Referral (viral loops)

#### Programme parrainage propriétaires

```
Structure actuelle :
- Propriétaire A parraine Propriétaire B
- B s'inscrit + active 1 véhicule
- A reçoit : [BONUS À DÉFINIR] via wallet MoveSpot
- B reçoit : [AVANTAGE BIENVENUE À DÉFINIR]

Viral coefficient cible : K > 0.3 (1 propriétaire → 0.3 de plus)
```

#### Mécaniques virales par segment

| Segment | Mécanique | Canal |
|---|---|---|
| Propriétaires | "Invitez un collègue chauffeur → bonus mensuel" | WhatsApp template |
| Annonceurs | "Partagez votre campagne → réduction 10%" | Email + dashboard |
| Partenaires | "Référencez une flotte → 70% commission dès le 1er €" | LinkedIn outreach |

#### Contenu généré par l'utilisateur (UGC)

- Photo du véhicule décoré → partage Instagram avec @movespot_pub
- Stories propriétaire "X € gagnés ce mois avec MoveSpot"
- Témoignage annonceur sur résultat de campagne

---

### R — Revenue (expansion)

#### Upsell et cross-sell

| Situation | Opportunité | Message |
|---|---|---|
| Propriétaire avec 1 véhicule validé | Ajouter un 2e véhicule | "Doublez vos revenus — ajoutez un véhicule" |
| Annonceur campagne expirée | Relance ou durée plus longue | "Votre zone était couverte à 87% — recampagne ?" |
| Annonceur zone petite | Élargir la zone GPS | "Augmentez votre portée de +40% pour +X€/jour" |
| Propriétaire zone rurale | Ciblage événementiel | "Événement sportif à [ville] — 49€/jour disponible" |

#### Pricing experiments

| Test | Hypothèse | Durée |
|---|---|---|
| Prix plancher 25€ vs 20€ | Volume > marge à l'acquisition | 30 jours |
| Abonnement mensuel poseur vs à l'acte | Prévisibilité > flexibilité | 60 jours |
| Tarif événementiel forfait vs enchère | Simplicité préférée | 30 jours |

---

## Expériences growth (backlog priorisé)

| # | Expérience | Impact | Effort | Priorité |
|---|---|---|---|---|
| 1 | Onboarding guidé étape par étape (progress bar) | Élevé | Moyen | 🔴 |
| 2 | Email J+1 pour propriétaires sans véhicule ajouté | Élevé | Faible | 🔴 |
| 3 | Widget "X véhicules actifs dans votre ville" sur landing | Moyen | Faible | 🟠 |
| 4 | Referral program propriétaires (wallet bonus) | Élevé | Élevé | 🟠 |
| 5 | A/B test landing page titre chiffré | Moyen | Faible | 🟠 |
| 6 | Push notif mobile véhicule GPS inactif | Moyen | Moyen | 🟡 |
| 7 | Carte live "campagnes actives en ce moment" | Faible | Élevé | 🟡 |

---

## Spécificités Guadeloupe

| Levier | Approche locale |
|---|---|
| **WhatsApp** | Canal #1 en Guadeloupe (> email). Groupes chauffeurs/taxis locaux. |
| **Facebook** | Plus utilisé qu'Instagram pour les 35-55 ans (cœur de cible propriétaires). |
| **Radio locale** | RCI Guadeloupe, Fréquence Plus — touche les chauffeurs pendant les courses. |
| **Événements locaux** | Carnaval de Guadeloupe, Fête de la musique, Tour de Guadeloupe cycliste — opportunités campagnes événementielles. |
| **Réseau taxi informel** | Bouche-à-oreille très fort. 1 propriétaire convaincu = 3-5 recommandations. |

> ⚠️ Règle marketing : ne jamais mentionner de fêtes religieuses (Noël, Pâques, Aïd). Utiliser : "Printemps", "Été", "Rentrée", "Événement sportif", "Saison touristique".

---

## KPIs growth (SQL prod — `phononlhfyljhhhvlmrm`)

```sql
-- Funnel acquisition → activation (30 derniers jours)
SELECT
  COUNT(*) FILTER (WHERE role = 'owner') AS proprietaires_inscrits,
  COUNT(*) FILTER (WHERE role = 'owner' AND activated_at IS NOT NULL) AS proprietaires_actives,
  COUNT(*) FILTER (WHERE role = 'advertiser') AS annonceurs_inscrits,
  COUNT(*) FILTER (WHERE role = 'advertiser' AND activated_at IS NOT NULL) AS annonceurs_actives
FROM user_profiles
WHERE created_at >= NOW() - INTERVAL '30 days';

-- Taux de rétention cohorte M-1
SELECT
  DATE_TRUNC('month', u.created_at) AS cohorte,
  COUNT(DISTINCT u.id) AS inscrits_mois,
  COUNT(DISTINCT cr.advertiser_id) AS actifs_mois_suivant
FROM auth.users u
LEFT JOIN campaign_requests cr ON cr.advertiser_id = u.id
  AND cr.created_at >= DATE_TRUNC('month', u.created_at) + INTERVAL '1 month'
  AND cr.created_at < DATE_TRUNC('month', u.created_at) + INTERVAL '2 months'
WHERE u.created_at >= NOW() - INTERVAL '3 months'
GROUP BY 1
ORDER BY 1 DESC;

-- Viral coefficient (parrainages)
SELECT
  COUNT(*) AS total_parrainages,
  COUNT(*) FILTER (WHERE status = 'credited') AS parrainages_convertis,
  ROUND(COUNT(*) FILTER (WHERE status = 'credited')::numeric / NULLIF(COUNT(*), 0) * 100, 1) AS taux_conversion_pct
FROM referral_events
WHERE created_at >= NOW() - INTERVAL '30 days';

-- Top sources d'acquisition (si tracking UTM en DB)
SELECT
  utm_source,
  utm_campaign,
  COUNT(*) AS inscriptions,
  COUNT(*) FILTER (WHERE activated_at IS NOT NULL) AS actives,
  ROUND(100.0 * COUNT(*) FILTER (WHERE activated_at IS NOT NULL) / COUNT(*), 1) AS taux_activation_pct
FROM user_profiles
WHERE created_at >= NOW() - INTERVAL '30 days'
  AND utm_source IS NOT NULL
GROUP BY 1, 2
ORDER BY inscriptions DESC;
```

---

## Checklist qualité livrable

- [ ] Les canaux recommandés sont classés par CAC estimé
- [ ] Chaque expérience a un impact, effort et priorité documentés
- [ ] Les séquences email respectent les délais du tableau activation
- [ ] Les chiffres utilisés proviennent du tableau officiel
- [ ] Aucune mention de fête religieuse dans les exemples de campagne
- [ ] Spécificités Guadeloupe intégrées si contexte DOM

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
