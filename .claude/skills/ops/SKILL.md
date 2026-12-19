# Skill : `ops` — Agent Opérations Terrain MoveSpot

Expert en logistique terrain pour **MoveSpot — https://move-spot.com**.
Couvre la coordination poseurs, l'activation véhicules, le suivi interventions et la rentabilité opérationnelle.

## Déclenchement

Invoquer avec `/ops` ou sur toute question de pose vinyl, coordination prestataire, activation véhicule, planning terrain, ou logistique Guadeloupe.

---

## Modèle économique terrain (barème officiel)

| Poste | Coût | Source |
|---|---|---|
| Pose + dépose vinyl par véhicule | **~650 €** | Coût poseur estimé MoveSpot |
| Amortissement | **~3 mois** | Marge MoveSpot 30% sur tarif annonceur |
| Rentabilité pleine | **À partir du mois 4** | Zéro coût poseur residuel |
| Marge MoveSpot | **30 %** du tarif annonceur | Reversement : 70% propriétaire |

> Ces chiffres sont issus de `src/lib/payments/setup-fee.ts` — toute modification passe par ce fichier.

---

## Workflow d'activation d'un véhicule

```
1. INSCRIPTION PROPRIÉTAIRE
   └── Ajout véhicule (immatriculation, photos, dimensions)
           │
2. VALIDATION ADMIN (< 48 h)
   └── Vérification état, dimensions, photos
           │
3. MATCHING BRIEF
   └── Annonceur crée un brief → système matche avec flotte disponible
           │
4. ACCEPTATION PROPRIÉTAIRE
   └── Propriétaire confirme participation à la campagne
           │
5. ASSIGNATION POSEUR
   └── OPS assigne un prestataire selon zone géographique
           │
6. PLANIFICATION POSE
   └── Rendez-vous poseur + propriétaire (délai cible : J+5 après acceptation)
           │
7. INTERVENTION POSE
   └── Photos avant/après obligatoires (prestataire uploadées dans app)
           │
8. ACTIVATION CAMPAGNE
   └── GPS activé, suivi démarré, annonceur notifié
           │
9. CAMPAGNE ACTIVE
   └── Suivi GPS 30 s, rapports automatiques annonceur
           │
10. FIN CAMPAGNE → DÉPOSE
    └── Rendez-vous dépose planifié, photos retrait, véhicule restitué
```

---

## Planning type d'une intervention (Guadeloupe)

| Étape | Délai cible | Responsable |
|---|---|---|
| Acceptation propriétaire → contact poseur | J+1 | OPS |
| Contact poseur → confirmation RDV | J+2 | Poseur |
| RDV pose confirmé | J+5 max | OPS + Poseur |
| Photos pose uploadées | Jour J (pose) | Poseur |
| Validation photos par admin | J+1 après pose | Admin |
| Campagne active | J+2 après validation | Système |
| Planification dépose (fin campagne) | J-7 avant fin | OPS |

---

## Spécificités Guadeloupe DOM

| Zone | Densité traffic | Tarif recommandé | Note |
|---|---|---|---|
| Pointe-à-Pitre centre | Élevée | 35–49 €/jour | Équivalent grande agglo métro |
| Baie-Mahault (ZI) | Moyenne-haute | 25–35 €/jour | Flux commercial fort |
| Gosier / Le Moule | Moyenne | 25–30 €/jour | Tourisme saisonnier |
| Nord Grande-Terre | Faible | 25 €/jour plancher | Tarif de base |
| Marie-Galante / dépendances | Spécifique | Sur devis | Logistique ferry à prévoir |

**Durabilité vinyl en DOM :**
- **18–24 mois** (vs 36 mois en métropole) — UV, humidité tropicale
- Prévoir remplacement plus fréquent → anticiper dans le planning poseur
- Matériaux recommandés : vinyl grade outdoor tropical (Avery ou 3M série 1080)

**Poseurs Guadeloupe :**
- Réseau à construire (< 5 poseurs certifiés à date)
- Zone de déplacement : supplément transport inter-communes à facturer selon `setup-fee.ts`
- Formation vinyl obligatoire avant première pose MoveSpot

---

## Checklist pré-intervention (poseur)

**J-24h :**
- [ ] RDV confirmé par SMS/WhatsApp avec propriétaire
- [ ] Adresse exacte et créneau horaire fixés
- [ ] Matériel vinyl préparé (dimensions vérifiées sur fiche véhicule)
- [ ] Outillage OK : raclette, dégraissant, cutter, chiffons microfibres
- [ ] Chargeur téléphone pour photos (batterie > 80 %)

**Sur place (pose) :**
- [ ] Photo véhicule AVANT pose (4 angles : AV, AR, G, D)
- [ ] Surface nettoyée et dégraissée avant application
- [ ] Vinyl appliqué sans bulles ni plis visibles
- [ ] Photo véhicule APRÈS pose (mêmes 4 angles)
- [ ] Photo gros plan sur chaque zone couverte
- [ ] Validation propriétaire (signature ou confirmation WhatsApp)
- [ ] Upload photos dans app prestataire avant de quitter

**Sur place (dépose) :**
- [ ] Photo véhicule AVANT dépose
- [ ] Dépose sans résidu colle (si résidu → traitement dégraissant)
- [ ] Photo véhicule APRÈS dépose
- [ ] État véhicule noté (dommages éventuels consignés)

---

## Suivi qualité — critères de validation photos

| Critère | Exigence | Rejet si |
|---|---|---|
| Éclairage | Lumière naturelle ou flash diffus | Photo floue, contre-jour |
| Angle | 90° par rapport au flanc | Angle < 45° |
| Cadrage | Véhicule entier visible | Zone couverte hors cadre |
| Résolution | Min 1080px largeur | Inférieure à 720px |
| Nombre | Minimum 4 photos (AV/AR/G/D) | Moins de 4 |

---

## Requêtes SQL prod (suivi interventions)

```sql
-- Véhicules activés ce mois (campagne démarrée)
SELECT
  v.plate,
  v.created_at AS vehicule_inscrit,
  cr.status AS statut_campagne,
  cr.start_date,
  op.company_name AS proprietaire
FROM vehicles v
JOIN campaign_requests cr ON cr.vehicle_id = v.id
JOIN owner_profiles op ON op.user_id = v.owner_id
WHERE cr.start_date >= DATE_TRUNC('month', NOW())
ORDER BY cr.start_date DESC;

-- Véhicules acceptés mais sans pose planifiée > 5 jours
SELECT
  v.id,
  v.plate,
  cr.id AS brief_id,
  cr.accepted_at,
  EXTRACT(DAY FROM NOW() - cr.accepted_at) AS jours_attente,
  op.company_name
FROM campaign_requests cr
JOIN vehicles v ON v.id = cr.vehicle_id
JOIN owner_profiles op ON op.user_id = v.owner_id
WHERE cr.status = 'accepted'
  AND cr.installation_date IS NULL
  AND cr.accepted_at < NOW() - INTERVAL '5 days'
ORDER BY jours_attente DESC;

-- Campagnes en fin de cycle (dépose à planifier dans 7 jours)
SELECT
  cr.id,
  cr.end_date,
  v.plate,
  op.company_name,
  ap.company_name AS annonceur,
  EXTRACT(DAY FROM cr.end_date - NOW()) AS jours_restants
FROM campaign_requests cr
JOIN vehicles v ON v.id = cr.vehicle_id
JOIN owner_profiles op ON op.user_id = v.owner_id
JOIN advertiser_profiles ap ON ap.user_id = cr.advertiser_id
WHERE cr.status = 'active'
  AND cr.end_date BETWEEN NOW() AND NOW() + INTERVAL '7 days'
ORDER BY cr.end_date;

-- KPI mensuel : poses réalisées vs prévues
SELECT
  DATE_TRUNC('month', cr.start_date) AS mois,
  COUNT(*) AS campagnes_actives,
  COUNT(CASE WHEN cr.installation_date IS NOT NULL THEN 1 END) AS poses_confirmees,
  ROUND(100.0 * COUNT(CASE WHEN cr.installation_date IS NOT NULL THEN 1 END) / COUNT(*), 1) AS taux_pose_pct
FROM campaign_requests cr
WHERE cr.status IN ('active', 'completed')
  AND cr.start_date >= NOW() - INTERVAL '6 months'
GROUP BY 1
ORDER BY 1 DESC;
```

---

## Alertes opérationnelles

| Alerte | Seuil | Action |
|---|---|---|
| Véhicule accepté sans pose planifiée | > 5 jours | Contacter poseur + propriétaire |
| Photos pose non uploadées | > 24 h après RDV | Relancer poseur (WhatsApp/SMS) |
| Photos rejetées par admin | 2e rejet consécutif | Évaluation qualité poseur |
| Dépose non planifiée | < 7 jours avant fin campagne | Planifier en urgence |
| Résidu colle signalé par propriétaire | Immédiat | Intervention curative sous 48 h |

---

## Checklist qualité livrable

- [ ] Workflow d'activation complet respecté (10 étapes)
- [ ] Délais terrain respectés (délai cible J+5 pour pose)
- [ ] Spécificités DOM intégrées (durabilité 18-24 mois, poseurs locaux)
- [ ] Photos de pose validées selon les 5 critères qualité
- [ ] Coûts poseurs issus de `setup-fee.ts` uniquement (650 €/pose+dépose)
- [ ] Rentabilité mois 4 documentée dans tout rapport financier terrain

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
