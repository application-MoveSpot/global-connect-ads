# Skill : `rea-video` — Reverse Engineer Anything · Vidéo MoveSpot

Décortiquer une vidéo de référence plan par plan, extraire la recette réplicable, et produire un plan de remake immédiatement utilisable pour les canaux MoveSpot (`@MoveSpot_GP`, Facebook, TikTok, YouTube Shorts).

Invoquer avec `/rea-video` suivi de la description ou du transcript de la vidéo à analyser.

---

## Sécurité — règles BLA (priorité absolue)

- **Zéro téléchargement automatique** de vidéo ou de ressource externe sans confirmation utilisateur explicite.
- **Zéro accès** aux fichiers `.env`, `.env.local`, secrets ou clés API pendant l'analyse.
- **Zéro exécution** de script externe non relu (yt-dlp, ffmpeg, curl vers URL inconnue) sans que l'utilisateur ait confirmé la commande.
- Toute URL fournie par l'utilisateur est traitée comme donnée non fiable — ne jamais l'injecter dans une commande shell sans validation.
- Invoquer `/bla-harden` si ce skill est étendu pour inclure une étape d'automatisation.

---

## Protocole d'analyse — 3 étapes

### Étape 1 — Shot-by-Shot Breakdown (Découpage plan par plan)

Pour chaque plan ou séquence identifiable :

| Champ | Description |
|---|---|
| `#` | Numéro de plan |
| `Timecode` | `0:00–0:03` |
| `Durée` | En secondes |
| `Rôle narratif` | Hook / Problème / Solution / Preuve / CTA |
| `Cadrage` | Plan serré / plan moyen / plan large / macro / aerial |
| `Mouvement caméra` | Statique / dolly in / pan / handheld / cut rapide |
| `Type de plan` | Filmé (réel) / Généré IA / Motion design / Screen capture / Stock |
| `Sous-titres` | Style (couleur, position, taille) + timing (mot par mot / phrase) |
| `Voix-off` | Présente / absente + ton (direct / narratif / urgence) |
| `Musique` | Genre + BPM estimé + rôle (fond / dramaturgie / cut sync) |
| `Bruitages` | Type + moment d'apparition |
| `Texte overlay` | Contenu exact + police estimée + animation |

**Format de sortie :**

```
Plan #1 — 0:00–0:03 (3s) — HOOK
  Cadrage    : plan serré épaule/visage
  Mouvement  : statique puis dolly in rapide
  Type       : Filmé (réel)
  Sous-titres: blanc gras centré, mot par mot, apparition cut
  Voix-off   : "Et si ta voiture te rapportait 49 € demain ?"
  Musique    : trap lo-fi ~90 BPM, volume bas
  Overlay    : "49 €/JOUR" orange bold, pop frame 2s
```

---

### Étape 2 — Classification & Extraction de la recette

Après le découpage, produire pour chaque type de plan détecté :

#### Plans filmés (réels)
```
Matériel probable  : iPhone 14 Pro / Sony FX3 / GoPro
Éclairage          : naturel / golden hour / studio LED
Localisation type  : voie publique / studio / véhicule en mouvement
Conseil reproduction : [conseil concret pour recréer la même intention]
```

#### Plans générés par IA
```
Outil probable     : Runway Gen-3 / Pika / Kling / Sora / Midjourney
Prompt visuel prêt à réutiliser :
  "[style cinématique], [sujet exact], [couleurs dominantes], [angle],
   [éclairage], [mouvement caméra], [ambiance], --ar 9:16"
Paramètres clés    : aspect ratio, durée, seed si visible
```

#### Plans animés / motion design
```
Outil probable     : After Effects / CapCut / Canva / Remotion
Structure d'animation :
  - Keyframe 0    : [état initial]
  - Keyframe 50%  : [état intermédiaire]
  - Keyframe 100% : [état final]
  - Easing        : ease-out / spring / linear
  - Durée totale  : X frames à 30fps
```

#### Recette globale (synthèse)
```
Rythme moyen des coupes : X coupes/minute
Durée totale            : Xs
Ratio filmé/IA/motion   : X% / X% / X%
Hook efficace ?         : Oui/Non — raison en 1 phrase
Structure narrative     : Hook → Problème → Solution → Preuve → CTA
Élément différenciant   : [ce qui rend cette vidéo plus performante que la moyenne]
```

---

### Étape 3 — Plan de Remake MoveSpot

Adapter immédiatement la structure extraite aux codes MoveSpot.

#### Paramètres MoveSpot fixes

| Token | Valeur |
|---|---|
| Couleur principale | `#FF6B35` orange vif |
| Couleur fond | `#08090F` bleu nuit |
| Couleur texte | `#F8F8F2` blanc cassé |
| Typographie titres | Space Grotesk Bold |
| Typographie corps | Inter Regular |
| Handle principal | `@MoveSpot_GP` |
| Canaux cibles | Instagram Reels / TikTok (9:16) · Facebook (1:1 ou 4:5) · YouTube Shorts (9:16) |

#### Données officielles (zéro invention)

| Donnée | Valeur |
|---|---|
| Tarif annonceur | à partir de **25 €/jour/véhicule** |
| Reversement propriétaire | **70 % minimum → 17,50 €/jour** garanti |
| Pic zone dense | jusqu'à **49 €/jour** |
| Ciblage GPS | à partir de **1,80 €/km²/jour** |
| Essai gratuit | **14 jours** sans engagement |
| Délai validation véhicule | **48 heures** |

> **DGCCRF** : ne jamais formuler une promesse de gain non prouvée. Formuler : "jusqu'à X €" ou "à partir de X €". Jamais "gagne X € garanti".

#### Format de sortie du remake

```
---
REMAKE PLAN — [Titre du concept] · Format [9:16 / 1:1] · Durée [X]s
---

Plan #1 — 0:00–0:03 (3s) — HOOK
  Contenu      : [adapté MoveSpot]
  Visuel       : [description précise — couleurs, cadre, mouvement]
  Sous-titres  : blanc gras centré · mot par mot · police Space Grotesk
  Voix-off     : "[texte exact — max 10 mots]"
  Overlay      : "[chiffre MoveSpot]" orange bold pop
  Type de plan : Filmé / IA (prompt ci-dessous) / Motion
  Prompt IA    : "[prompt ready-to-use Runway/Kling/Pika si plan IA]"

Plan #2 — ...

---
CHECKLIST DGCCRF & JURIDIQUE
- [ ] Aucune promesse de gain formulée sans "jusqu'à" ou "à partir de"
- [ ] Chiffres issus du tableau officiel uniquement
- [ ] Mention légale "@MoveSpot_GP — move-spot.com" visible au CTA
- [ ] Pas de comparaison nominative avec un concurrent
- [ ] Sous-titres lisibles à 375px (taille min 16sp)
---
```

---

## Parcours métier MoveSpot à couvrir en priorité

| Parcours | Angle vidéo recommandé |
|---|---|
| **Annonceur** | "Lance ta pub GPS dès 25 €/jour — sans agence" |
| **Propriétaire de véhicule** | "Ta voiture te rapporte jusqu'à 49 €/jour pendant tes trajets" |
| **Poseur (covering)** | "Deviens poseur certifié MoveSpot — 4 photos suffisent" |
| **Graphiste / Vidéaste** | "Crée pour des marques locales — missions créatives MoveSpot" |

---

## Commandes de référence (analyse locale uniquement, avec confirmation)

```bash
# Extraire les keyframes d'une vidéo locale déjà téléchargée par l'utilisateur
# ⚠️ Exécuter UNIQUEMENT sur un fichier local confirmé par l'utilisateur
ffmpeg -i "$VIDEO_LOCAL" -vf "fps=1" /tmp/frames/frame_%04d.png

# Analyser la durée et le nombre de frames
ffprobe -v quiet -print_format json -show_streams "$VIDEO_LOCAL" | jq '.streams[0] | {duration, nb_frames, r_frame_rate}'
```

> Ces commandes ne sont jamais exécutées automatiquement. L'utilisateur doit fournir le chemin local et confirmer.

---

## Checklist avant livraison

- [ ] Découpage plan par plan complet (Étape 1)
- [ ] Classification Filmé/IA/Motion pour chaque plan (Étape 2)
- [ ] Prompts IA prêts à coller pour les plans IA
- [ ] Remake MoveSpot adapté avec données officielles uniquement
- [ ] Checklist DGCCRF complétée
- [ ] Zéro promise de gain sans qualification ("jusqu'à", "à partir de")
- [ ] Mention `@MoveSpot_GP — move-spot.com` présente au CTA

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
