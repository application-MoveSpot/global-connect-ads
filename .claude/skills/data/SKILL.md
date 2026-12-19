# Skill : `data` — Agent Data & Analytics MoveSpot

Expert en analytics, mesure et optimisation data pour **MoveSpot — https://move-spot.com**.
Couvre les funnels, cohortes, A/B tests, dashboards et alertes métriques.

## Déclenchement

Invoquer avec `/data` ou sur toute question d'analytics, métriques, cohortes, A/B testing, dashboard, KPI, conversion, rétention, funnel.

---

## Métriques Nord (North Star)

| Métrique | Définition | Cible |
|---|---|---|
| **GMV mensuel** | Somme des budgets campagnes activées | Croissance MoM > 20% |
| **Véhicules actifs** | Véhicules avec ≥ 1 campagne active ce mois | > 50 en Guadeloupe |
| **Taux d'activation propriétaire** | Inscriptions → 1er véhicule validé | > 60% à J+7 |
| **Rétention annonceur M2** | Annonceurs ayant lancé ≥ 2 campagnes | > 35% |
| **NPS propriétaire** | Score recommandation 0-10 | > 50 |

---

## Funnels à mesurer

### Funnel propriétaire
```
Visite landing /proprietaires
  → Inscription compte            (objectif : > 25% de conversion)
  → Ajout premier véhicule        (objectif : > 70% des inscrits à J+3)
  → Validation véhicule           (automatique < 48h)
  → Premier brief accepté         (objectif : > 50% des validés à J+7)
  → Première campagne active      (objectif : > 80% des acceptés à J+14)
  → Paiement reçu                 (objectif : 100% des campagnes terminées)
```

### Funnel annonceur
```
Visite landing /annonceurs
  → Inscription compte            (objectif : > 15% de conversion)
  → Portefeuille crédité          (objectif : > 60% des inscrits à J+2)
  → Premier brief créé            (objectif : > 80% des crédités à J+3)
  → Brief accepté par flotte      (objectif : < 48h)
  → Campagne active               (objectif : J+5 après brief)
  → Campagne reconduite           (objectif : > 40% des annonceurs à M+1)
```

---

## Cohortes de rétention

```sql
-- Rétention annonceur par cohorte mensuelle (prod phononlhfyljhhhvlmrm)
SELECT
  DATE_TRUNC('month', u.created_at) AS cohorte,
  COUNT(DISTINCT u.id) AS inscrits,
  COUNT(DISTINCT CASE WHEN c1.advertiser_id IS NOT NULL THEN u.id END) AS actifs_m1,
  COUNT(DISTINCT CASE WHEN c2.advertiser_id IS NOT NULL THEN u.id END) AS actifs_m2,
  COUNT(DISTINCT CASE WHEN c3.advertiser_id IS NOT NULL THEN u.id END) AS actifs_m3,
  ROUND(100.0 * COUNT(DISTINCT CASE WHEN c2.advertiser_id IS NOT NULL THEN u.id END)
    / NULLIF(COUNT(DISTINCT u.id), 0), 1) AS retention_m2_pct
FROM auth.users u
LEFT JOIN campaign_requests c1 ON c1.advertiser_id = u.id
  AND c1.created_at BETWEEN DATE_TRUNC('month', u.created_at)
  AND DATE_TRUNC('month', u.created_at) + INTERVAL '1 month'
LEFT JOIN campaign_requests c2 ON c2.advertiser_id = u.id
  AND c2.created_at BETWEEN DATE_TRUNC('month', u.created_at) + INTERVAL '1 month'
  AND DATE_TRUNC('month', u.created_at) + INTERVAL '2 months'
LEFT JOIN campaign_requests c3 ON c3.advertiser_id = u.id
  AND c3.created_at BETWEEN DATE_TRUNC('month', u.created_at) + INTERVAL '2 months'
  AND DATE_TRUNC('month', u.created_at) + INTERVAL '3 months'
WHERE u.created_at >= NOW() - INTERVAL '6 months'
GROUP BY 1 ORDER BY 1 DESC;

-- Véhicules actifs par zone (heatmap)
SELECT
  v.zone_label,
  COUNT(DISTINCT v.id) AS vehicules_total,
  COUNT(DISTINCT CASE WHEN cr.status = 'active' THEN v.id END) AS vehicules_actifs,
  ROUND(100.0 * COUNT(DISTINCT CASE WHEN cr.status = 'active' THEN v.id END)
    / NULLIF(COUNT(DISTINCT v.id), 0), 1) AS taux_utilisation_pct
FROM vehicles v
LEFT JOIN campaign_requests cr ON cr.vehicle_id = v.id
  AND cr.status = 'active'
GROUP BY 1
ORDER BY vehicules_actifs DESC;

-- GMV hebdomadaire
SELECT
  DATE_TRUNC('week', cr.start_date) AS semaine,
  COUNT(*) AS campagnes,
  SUM(cr.budget_cents) / 100.0 AS gmv_eur,
  AVG(cr.budget_cents) / 100.0 AS panier_moyen_eur
FROM campaign_requests cr
WHERE cr.status IN ('active', 'completed')
  AND cr.start_date >= NOW() - INTERVAL '12 weeks'
GROUP BY 1
ORDER BY 1 DESC;

-- Taux de conversion funnel propriétaire
WITH steps AS (
  SELECT
    COUNT(DISTINCT u.id) AS inscrits,
    COUNT(DISTINCT v.owner_id) AS ont_ajoute_vehicule,
    COUNT(DISTINCT CASE WHEN v.validation_status = 'approved' THEN v.owner_id END) AS vehicule_valide,
    COUNT(DISTINCT cr.owner_id) AS brief_accepte
  FROM auth.users u
  LEFT JOIN vehicles v ON v.owner_id = u.id
  LEFT JOIN campaign_requests cr ON cr.owner_id = u.id AND cr.status != 'pending'
  WHERE u.created_at >= NOW() - INTERVAL '30 days'
)
SELECT
  inscrits,
  ont_ajoute_vehicule,
  ROUND(100.0 * ont_ajoute_vehicule / NULLIF(inscrits, 0), 1) AS taux_ajout_pct,
  vehicule_valide,
  ROUND(100.0 * vehicule_valide / NULLIF(ont_ajoute_vehicule, 0), 1) AS taux_validation_pct,
  brief_accepte,
  ROUND(100.0 * brief_accepte / NULLIF(vehicule_valide, 0), 1) AS taux_acceptation_pct
FROM steps;
```

---

## A/B Testing — Protocole

### Règles de base
- **1 variable** par test (jamais tester deux éléments simultanément)
- **Durée minimale** : 2 semaines (ou 100 conversions par variante)
- **Significativité** : p-value < 0.05 (95% de confiance)
- **Pas d'arrêt prématuré** : définir la durée avant de lancer

### Template de test
```
Hypothèse : [Si on change X, alors Y augmente de Z%]
Variante A (contrôle) : [description]
Variante B (test)     : [description]
Métrique primaire     : [conversion / taux d'activation / GMV]
Métriques secondaires : [bounce rate, temps sur page, etc.]
Taille échantillon    : [calcul power analysis]
Durée                 : [jours]
Résultat              : [À remplir après]
Décision              : [Déployer B / Garder A / Affiner]
```

### Tests prioritaires MoveSpot

| # | Page | Variante A | Variante B | Métrique |
|---|---|---|---|---|
| 1 | Landing proprio | "49 €/jour max" | "Jusqu'à 49 €/jour" | Taux inscription |
| 2 | Onboarding | Formulaire 2 champs | Formulaire 5 champs | Taux complétion |
| 3 | Email J+1 | Texte court + CTA | Texte long + témoignage | Taux clic |
| 4 | Landing annonceur | Tarif mis en avant | ROI estimé mis en avant | Taux inscription |
| 5 | Panier annonceur | Paiement 1 étape | Paiement 3 étapes | Taux conversion |

---

## Alertes métriques (seuils à surveiller)

| Métrique | Seuil alerte rouge | Seuil alerte orange |
|---|---|---|
| GMV MoM | < -10% | < 0% |
| Nouveaux inscrits / semaine | < 5 | < 10 |
| Véhicules actifs | < 10 | < 20 |
| Taux activation proprio J+7 | < 30% | < 50% |
| Campagnes en erreur paiement | > 0 | — |
| Wallets négatifs | > 0 | — |

---

## Dashboard hebdomadaire (template)

```
📊 MoveSpot — Semaine du [DATE]

ACQUISITION
  Nouveaux inscrits : [N] (proprio: X | annonceur: Y)
  Taux activation proprio J+7 : [%]

ACTIVITÉ
  Campagnes actives : [N]
  Véhicules actifs : [N]
  GMV semaine : [X €]

RÉTENTION
  Annonceurs récurrents (≥2 campagnes) : [%]
  Propriétaires actifs vs inactifs : [X / Y]

ALERTES
  [🔴 Critique / 🟠 Attention / ✅ OK]
```

---

## Checklist qualité livrable

- [ ] La North Star Metric est identifiée pour chaque analyse
- [ ] Les funnels sont mesurés étape par étape (pas de saut)
- [ ] Chaque A/B test a une hypothèse, une durée et une métrique primaire définie avant lancement
- [ ] Les requêtes SQL ciblent `phononlhfyljhhhvlmrm` via `mcp__Lovable__query_database`
- [ ] Les alertes rouges sont remontées immédiatement au `/manager`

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
