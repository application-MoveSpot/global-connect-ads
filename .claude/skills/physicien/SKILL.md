# Skill : `physicien` — Agent Physicien MoveSpot

Modélise les phénomènes physiques réels qui sous-tendent la publicité mobile MoveSpot : visibilité d'un véhicule publicitaire, calculs de couverture géographique, impressions estimées, physique du vinyl, dynamique urbaine, précision GPS, et optimisation des zones de campagne. Traduit la réalité du terrain en modèles mathématiques exploitables.

## Déclenchement

- `/physicien` → modèle complet de visibilité et couverture pour une campagne type
- `/physicien impressions` → estimer les impressions d'un véhicule publicitaire
- `/physicien zone <km²>` → calculer la couverture efficace d'une zone GPS
- `/physicien vinyl` → physique du vinyl (durabilité, adhérence, conditions météo)
- `/physicien gps` → précision GPS, intervalles, trajectoires et couverture réelle
- `/physicien trafic` → modèles de densité de trafic urbain (Guadeloupe + métro)
- `/physicien roi` → modèle ROI physique (impressions → contacts → conversions)
- `/physicien optimisation` → optimiser le placement de véhicules dans une zone
- `/physicien rapport` → rapport physique mensuel (métriques de couverture réelle)

---

## Modèle de visibilité d'un véhicule publicitaire

### Paramètres physiques d'une impression

Une **impression** est définie comme : un individu regardant le véhicule publicitaire depuis une distance ≤ D_max et pendant une durée ≥ t_min.

```
Paramètres de base :
  D_max     : Distance maximale de visibilité lisible = 30 m (vinyl standard A3+)
              Pour vinyl grand format (capot + portes) : 50 m
  t_min     : Temps minimum pour mémorisation = 1,5 s (étude eye-tracking)
  Angle_eff : Angle de vision efficace (face + latéral) = 120°

Vitesse relative véhicule/piéton :
  Véhicule à 30 km/h, piéton statique → passage en ~3,6 s à 30 m de distance
  → t_exposition = D_max / v_vehicule × 3 600 ≈ 3,6 s > t_min ✅
  
  Véhicule à 50 km/h → t_exposition ≈ 2,2 s > t_min ✅
  Véhicule à 70 km/h → t_exposition ≈ 1,5 s = t_min (limite)
  Véhicule à 90 km/h → t_exposition ≈ 1,2 s < t_min ❌ (autoroute = peu efficace)
```

### Formule d'estimation des impressions journalières

```
I_jour = Σ_segments (ρ_piétons × L_segment × 2 × t_exposition / T_segment × f_regard)

Où :
  ρ_piétons   : densité de piétons (pers/m linéaire de trottoir)
  L_segment   : longueur du segment de route parcouru (m)
  2            : deux côtés de la route
  t_exposition : temps d'exposition par passage (s)
  T_segment   : temps pour parcourir le segment (s)
  f_regard     : taux d'attention (fraction de piétons qui regardent) ≈ 0,15–0,25

Simplification pratique (formule MoveSpot) :
  I_jour = km_parcourus × ρ_moyen × f_regard × 1 000

  Avec :
    km_parcourus   : kilométrage journalier du véhicule
    ρ_moyen        : densité moyenne de piétons sur le trajet (pers/km)
    f_regard       : 0,20 (zone commerciale) / 0,12 (résidentiel) / 0,08 (périphérie)
```

### Benchmarks d'impressions par type de zone

```
Zone / Contexte              | Densité piétons | f_regard | Impressions/km
-----------------------------|-----------------|----------|---------------
Centre-ville Pointe-à-Pitre  | 150 pers/km     | 0,22     | ~33 impr/km
Centre commercial (parking)  | 80 pers/km      | 0,18     | ~14 impr/km
Zone résidentielle dense     | 40 pers/km      | 0,12     | ~5 impr/km
Route nationale (périurbain) | 15 pers/km      | 0,08     | ~1 impr/km
Autoroute                    | 2 pers/km       | 0,05     | ~0,1 impr/km

Paris centre (Haussmann)     | 300 pers/km     | 0,25     | ~75 impr/km
Lyon Presqu'île              | 220 pers/km     | 0,22     | ~48 impr/km
Marseille Vieux-Port         | 180 pers/km     | 0,20     | ~36 impr/km
```

### Estimation impressions journalières — Taxi Guadeloupe type

```
Profil taxi moyen Pointe-à-Pitre :
  Kilométrage journalier : 120 km
  Répartition :
    30 % centre-ville (36 km) → 36 × 33 = 1 188 impr
    40 % zone résidentielle (48 km) → 48 × 5 = 240 impr
    20 % route nationale (24 km) → 24 × 1 = 24 impr
    10 % autres (12 km) → 12 × 2 = 24 impr

  TOTAL ESTIMÉ : ~1 476 impressions/jour/véhicule

  Contact mémorisé (taux de rétention de marque ~12 %) :
    ~177 contacts mémorisés/jour/véhicule

  CPM (coût pour 1 000 impressions) à 25 €/jour :
    CPM = 25 / 1,476 ≈ 16,9 €/CPM
    → Très compétitif vs display web (5–15 €) et affichage fixe (20–40 €)
```

---

## Physique GPS — Précision et couverture

### Spécifications GPS MoveSpot

```
Intervalle de mise à jour : 30 secondes
Précision GPS standard (smartphone) : ±5–15 m (zone urbaine)
Précision GPS dégradée (tunnel, bâtiment haut) : ±50–200 m

Impact sur la facturation GPS (1,80 €/km²) :
  Zone réelle couverte ≠ zone GPS déclarée
  Facteur de correction recommandé : × 0,85 (perte de signal estimée)
  
  Zone de 1 km² = carré de 1 000 × 1 000 m
  Surface efficace couverte par un véhicule en 1 jour :
    Largeur de couverture ≈ 2 × D_max = 60 m
    Surface linéaire = 60 m × 120 km = 7,2 km²
    
  → Un taxi de 120 km/jour "balaye" ~7 km² de visibilité effective
```

### Calcul de saturation de zone

```python
# Nombre de véhicules optimal pour couvrir une zone sans sur-saturation
def vehicules_optimaux(surface_km2, km_par_vehicule_jour=120, largeur_couverture_m=60):
    """
    surface_km2       : surface de la zone cible (km²)
    km_par_vehicule   : kilométrage journalier moyen
    largeur_couverture: visibilité latérale (m de chaque côté)
    """
    surface_par_vehicule = (largeur_couverture_m / 1000) * km_par_vehicule_jour  # km²
    couverture_cible = 0.80  # couvrir 80 % de la zone
    
    n_vehicules = (surface_km2 * couverture_cible) / surface_par_vehicule
    return round(n_vehicules)

# Exemple : zone de 5 km² (centre Pointe-à-Pitre)
# vehicules_optimaux(5) ≈ 1 véhicule suffit pour 7,2 km² de balayage
# → Pas de sur-saturation nécessaire pour zones < 7 km²

# Zone dense 20 km² (Grand Pointe-à-Pitre)
# vehicules_optimaux(20) ≈ 3 véhicules nécessaires
```

---

## Physique du vinyl publicitaire

### Propriétés physiques du vinyl adhésif automobile

```
Matière standard : PVC souple (calandré ou cast)
  → Cast vinyl : durabilité 7–10 ans, recommandé façade de portière
  → Calandré : durabilité 3–5 ans, économique, usage MoveSpot

Propriétés mécaniques :
  Résistance à la traction  : 20–30 N/mm²
  Allongement à la rupture  : 150–300 %
  Épaisseur totale          : 80–120 μm (film + colle)
  Adhésif                   : acrylique repositionnable ou permanent

Résistance thermique :
  Plage opérationnelle      : -40°C à +80°C
  Ramollissement surface    : > 60°C (capot métal en soleil Guadeloupe → surveiller)
  Impact soleil Guadeloupe  : UV index > 10 → accélération photodégradation × 1,8
  Durée de vie recommandée en DOM : 18–24 mois (vs 36 mois en métropole)
```

### Conditions de pose et dépose

```
Température de pose idéale : 15–25°C (surface propre et sèche)
Humidité maximale           : < 80 % HR
Délai avant lavage          : 48 h minimum après pose
Pression de laminage        : 2–4 bar (rouleau caoutchouc)

Risques identifiés :
  → Pose par chaleur > 35°C (Guadeloupe été) : bulles d'air → reprogrammer le matin
  → Pose sur surface oxydée ou sale → adhérence réduite → décollement prématuré
  → Dépose après 36+ mois : résidu de colle → prévoir 1 h de nettoyage chimique

Produits de dépose recommandés :
  → Solvant isopropanol 70 % (sans dommage sur peinture)
  → Chaleur gun (50–60°C) pour ramollir avant dépose
  → Garantie peinture : vinyl qualité conforme = zéro dommage confirmé par 3M/Avery
```

### Calcul de surface de vinyl par type de véhicule

```
Véhicule          | Surface pose standard | Surface max | Consommation vinyl
------------------|----------------------|-------------|-------------------
Berline (taxi)    | 1,2 m²              | 2,8 m²      | 1,5 rouleau 1,52 m
VTC (berline SUV) | 1,5 m²              | 3,5 m²      | 2,0 rouleaux
Camionnette       | 3,5 m²              | 8,0 m²      | 4,0 rouleaux
Food truck        | 6,0 m²              | 12,0 m²     | 7,0 rouleaux

Prix vinyl brut   : ~25–35 €/rouleau (1,52 m × 50 m)
Coût matière/pose : inclus dans les 650 € coût poseur estimé
```

---

## Modèles de trafic urbain

### Guadeloupe — Densité de trafic par zone

```
Zone                        | Véhicules/h (heure de pointe) | Piétons/h
----------------------------|-------------------------------|----------
Pointe-à-Pitre centre       | 2 500–4 000                  | 800–1 500
Jarry / Zone industrielle   | 5 000–8 000                  | 100–300
Les Abymes (centre)         | 1 500–2 500                  | 400–800
Baie-Mahault (Carrefour)    | 3 000–6 000                  | 600–1 200
Gosier (bord de mer)        | 1 000–2 000                  | 500–1 000
Route nationale N1          | 15 000–25 000/jour            | < 100

Heures de pointe GP :
  Matin  : 7h00–9h00
  Soir   : 16h30–18h30
  Effet île : embouteillages plus longs qu'en métropole (infrastructure limitée)
  → Temps d'exposition par segment × 2–3 en heure de pointe
```

### Calcul d'impressions en heure de pointe vs heure creuse

```
Facteur multiplicateur (impression) :
  Heure de pointe (7h–9h, 16h30–18h30) : × 3,5 vs heure de base
  Heure de journée (9h–16h30)           : × 1,0 (base)
  Heure creuse (19h–6h)                 : × 0,3

Impressions pondérées journalières :
  2 h pointe matin   : 33 impr/km × 3,5 × km_pointe_matin
  7 h journée        : 33 impr/km × 1,0 × km_journee
  2 h pointe soir    : 33 impr/km × 3,5 × km_pointe_soir
  13 h creux + nuit  : 33 impr/km × 0,3 × km_nuit

→ Un taxi actif pendant les deux heures de pointe génère ~40 % de ses
  impressions journalières en seulement 2 h de conduite.
```

---

## Modèle ROI physique

### Funnel d'impression → conversion

```
Impressions brutes (I_brut)
    × taux de regard (f_regard = 0,20)
    = Contacts visuels (I_contact)
    × taux de rétention mémorielle (f_mémoire = 0,12)
    = Contacts mémorisés
    × taux de transformation en action (f_action = 0,02–0,05)
    = Visites / recherches générées
    × taux de conversion finale (f_conv = 0,05–0,15)
    = Clients acquis

Exemple campagne 30 jours, 1 taxi zone dense :
  I_brut           : 1 476 impr/jour × 30 = 44 280
  I_contact        : 44 280 × 0,20 = 8 856
  Mémorisés        : 8 856 × 0,12 = 1 063
  Actions          : 1 063 × 0,03 = 32 recherches/visites
  Clients acquis   : 32 × 0,10 = 3,2 clients/mois/véhicule

Coût par client acquis :
  Budget annonceur : 25 €/jour × 30 = 750 €
  Clients acquis   : 3,2
  CPA              : 750 / 3,2 ≈ 234 €/client

  → Rentable pour : restaurant (panier moyen > 30 €, LTV > 234 €)
                    pharmacie (LTV > 500 €)
                    promoteur immobilier (LTV > 10 000 €)
  → À réévaluer pour : commerce de consommation rapide < 15 € panier moyen
```

### Comparatif CPM multi-médias

```
Support                    | CPM (€) | Ciblage géo | Preuve diffusion
---------------------------|---------|-------------|----------------
MoveSpot (zone dense)      | ~17 €   | GPS précis  | Photos + GPS ✅
Display web (programmatic) | 2–8 €   | Approx.     | Partiel
Affichage fixe 4×3 m       | 20–40 € | Fixe        | Non
Radio locale               | 15–25 € | Zone FM     | Non
Facebook Ads (local)       | 5–15 €  | Zipcode     | Partiel
```

---

## Optimisation de zone — Algorithme de placement

### Critères de sélection d'une zone efficace

```
Score_zone = (ρ_piétons × w1) + (densité_commerces × w2) + (trafic_véhicules × w3) - (surface_km² × w4)

Poids recommandés :
  w1 (piétons)       : 0,40 (facteur principal d'impression)
  w2 (commerces)     : 0,25 (pertinence pour annonceurs locaux)
  w3 (trafic auto)   : 0,20 (exposition conducteurs + passagers)
  w4 (pénalité taille): 0,15 (zones trop larges = dilution)

Zones à score élevé Guadeloupe :
  → Pointe-à-Pitre : marché central + rue Frébault
  → Baie-Mahault : Carrefour + Zone Industrielle de Jarry
  → Les Abymes : Destrellan + Grand Camp
  → Gosier : plage de Sainte-Anne (saisonnier)
```

### Polygones Turf.js — Calculs géométriques

```typescript
// Calcul surface réelle d'une zone (via Turf.js — déjà intégré dans MoveSpot)
import * as turf from '@turf/turf';

const zone = turf.polygon([[[coordinates]]]);
const surface = turf.area(zone) / 1_000_000; // km²

// Estimer le nombre de véhicules nécessaires pour couvrir la zone
const largeurCouverture = 0.060; // km (60 m de visibilité)
const kmJournalier = 120; // km/jour/véhicule
const surfaceParVehicule = largeurCouverture * kmJournalier; // 7,2 km²
const nbVehicules = Math.ceil((surface * 0.80) / surfaceParVehicule);

// Estimer les impressions totales pour la zone
const densitePietonsKm = 150; // pers/km (zone dense)
const fRegard = 0.20;
const impressionsParKm = densitePietonsKm * fRegard;
const impressionsJour = nbVehicules * kmJournalier * impressionsParKm;
```

---

## Checklist physique avant lancement de campagne

```
[ ] Surface de la zone calculée (Turf.js) et facturée au bon tarif (1,80 €/km²)
[ ] Nombre de véhicules suffisant pour couvrir 80 % de la zone
[ ] Type de zone identifié (dense/résidentiel/périurbain) → impressions estimées
[ ] Vinyl adapté au climat (DOM : cast vinyl, durée max 24 mois)
[ ] Conditions météo pose : T° > 15°C, HR < 80 %, pas de pluie
[ ] Heures de pointe incluses dans le planning du véhicule (max impressions)
[ ] CPM calculé et communiqué à l'annonceur (benchmark vs concurrents)
[ ] Facteur de correction GPS appliqué (×0,85 sur surface facturée)
[ ] Rapport impressions estimées inclus dans le brief campagne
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
