# Skill : `product` — Agent Product MoveSpot

Expert en product management pour **MoveSpot — https://move-spot.com**.
Couvre la roadmap, la priorisation des features, les user stories, les sprints et la dette technique.

## Déclenchement

Invoquer avec `/product` ou sur toute question de roadmap, feature, user story, sprint, backlog, priorisation, UX, dette technique, spécification.

---

## Vision produit

**MoveSpot** : la plateforme la plus simple pour connecter annonceurs locaux et véhicules en circulation, avec un ciblage GPS précis et un reversement transparent.

**Principe directeur :** chaque feature doit réduire le temps entre "inscription" et "premier euro gagné" (propriétaire) ou "premier euro dépensé avec résultat mesurable" (annonceur).

---

## Rôles produit et leurs jobs-to-be-done

| Rôle | Job principal | Friction actuelle |
|---|---|---|
| **Propriétaire** | Gagner de l'argent sans effort supplémentaire | Validation trop longue, pose mal coordonnée |
| **Annonceur** | Atteindre des clients locaux à budget maîtrisé | Zone GPS complexe à définir, ROI peu visible |
| **Chauffeur** | Accepter des missions facilement | Manque de notifications, photos fastidieuses |
| **Prestataire** | Trouver des chantiers réguliers | Peu de visibilité sur la demande à venir |
| **Partenaire** | Générer des commissions passives | Tableau de bord commissions peu lisible |

---

## Framework de priorisation — ICE Score

```
ICE = Impact × Confidence × Ease
      (1-10)    (1-10)       (1-10)

Impact    : Effet sur la North Star Metric (GMV, activation, rétention)
Confidence: Certitude que ça marchera (data, tests, benchmark)
Ease      : Facilité d'implémentation (1 = très difficile, 10 = trivial)

Priorité :
  ICE > 400 → Sprint courant
  ICE 200-400 → Prochain sprint
  ICE < 200 → Backlog
```

---

## Backlog produit (priorisé ICE)

### 🔴 Sprint courant (ICE > 400)

| Feature | Impact | Conf. | Ease | ICE | Rôle |
|---|---|---|---|---|---|
| Onboarding guidé étape par étape (progress bar) | 9 | 8 | 7 | 504 | Proprio + Annonceur |
| Notifications push véhicule GPS inactif | 8 | 7 | 7 | 392 → 🟠 | Proprio |
| Dashboard annonceur : impressions estimées en temps réel | 8 | 6 | 6 | 288 → 🟠 | Annonceur |

### 🟠 Prochain sprint (ICE 200-400)

| Feature | Impact | Conf. | Ease | ICE | Rôle |
|---|---|---|---|---|---|
| Email relance J+1 si véhicule non ajouté | 7 | 8 | 8 | 448 → 🔴 | Proprio |
| Calculateur ROI annonceur sur landing page | 7 | 7 | 6 | 294 | Annonceur |
| Tableau de bord commissions partenaire | 6 | 8 | 7 | 336 | Partenaire |
| Photos pose : guide visuel intégré à l'app | 6 | 7 | 6 | 252 | Chauffeur/Prestataire |
| Referral program proprio (wallet bonus) | 8 | 6 | 4 | 192 → backlog | Proprio |

### 🟡 Backlog (ICE < 200)

| Feature | Description | Rôle |
|---|---|---|
| Carte live "campagnes actives en ce moment" | Vue publique sur move-spot.com | Annonceur |
| Abonnement mensuel prestataire | Facturation récurrente poseurs | Prestataire |
| Multi-langue (créole guadeloupéen) | Accessibilité locale DOM | Tous |
| App mobile native (iOS/Android) | PWA actuelle suffisante à court terme | Tous |
| Enchère dynamique par zone | Prix temps réel selon demande | Annonceur |

---

## Template User Story

```
En tant que [RÔLE]
Je veux [ACTION]
Afin de [BÉNÉFICE MESURABLE]

Critères d'acceptation :
  ✅ [Critère 1 — testable]
  ✅ [Critère 2 — testable]
  ✅ [Critère 3 — testable]

Définition of Done :
  □ Code reviewé et mergé sur main
  □ Tests unitaires passants
  □ Testé manuellement sur preview Lovable
  □ Pas de régression sur les autres rôles
  □ Déployé en prod et vérifié
```

### Exemples MoveSpot

```
En tant que propriétaire de taxi
Je veux recevoir une notification quand mon véhicule est sélectionné pour une campagne
Afin de pouvoir accepter ou refuser rapidement et ne pas rater de revenus

Critères d'acceptation :
  ✅ Notification push reçue < 5 min après sélection
  ✅ Notification contient : annonceur, durée, montant estimé
  ✅ Bouton "Accepter" et "Refuser" directement depuis la notification
  ✅ Délai de réponse : 24h avant assignation automatique à un autre véhicule
```

```
En tant qu'annonceur PME
Je veux voir en temps réel le nombre d'impressions générées par ma campagne
Afin d'évaluer le ROI et décider de reconduire ou non

Critères d'acceptation :
  ✅ Dashboard mis à jour toutes les heures
  ✅ Affiche : impressions totales, véhicules actifs, km parcourus en zone
  ✅ Comparaison avec la semaine précédente
  ✅ Export CSV disponible
```

---

## Sprint planning (format)

```
Sprint [N] — du [DATE] au [DATE] (2 semaines)

Objectif sprint : [1 phrase sur l'impact attendu]

STORIES ENGAGÉES :
  [ ] [STORY-001] [titre] — [points] pts — [assigné à]
  [ ] [STORY-002] [titre] — [points] pts — [assigné à]

DETTE TECHNIQUE :
  [ ] [TECH-001] [description] — [points] pts

CAPACITÉ : [X pts disponibles] | ENGAGÉ : [Y pts]

CRITÈRE DE SUCCÈS DU SPRINT :
  → [Métrique mesurable à la fin du sprint]
```

---

## Dette technique MoveSpot (catalogue)

| Réf | Description | Impact | Effort | Priorité |
|---|---|---|---|---|
| TECH-001 | `routeTree.gen.ts` : vérifier cohérence après chaque merge | Moyen | Faible | 🟠 |
| TECH-002 | Types Supabase : régénérer après chaque migration | Élevé | Faible | 🔴 |
| TECH-003 | Tests E2E : couvrir le funnel paiement Stripe | Élevé | Élevé | 🟠 |
| TECH-004 | Bundle size : analyser et réduire (objectif < 300 KB gzip) | Moyen | Moyen | 🟡 |
| TECH-005 | RLS : audit complet des politiques sur toutes les tables | Élevé | Moyen | 🔴 |

---

## Règles produit MoveSpot

- **Pas de feature sans métrique de succès définie avant dev**
- **Mobile first** : toute nouvelle UI testée à 390px avant desktop
- **Pas de dette volontaire** : si le fix prend < 30 min, le faire dans le sprint
- **Pas de feature flag** pour les fonctionnalités permanentes — changer le code
- **Terminology** : utiliser les termes exacts du CLAUDE.md (brief, campagne, véhicule, portefeuille, reversement)
- **Mentions légales** : aucune fête religieuse dans les copies UI ou les exemples de campagne

---

## Coordination avec les autres agents

| Situation | Agent à consulter |
|---|---|
| Feature implique un paiement | `/comptable` + `/sourcier` |
| Feature collecte des données personnelles | `/avocat` (RGPD) |
| Feature modifie l'API ou des Server Functions | `/cybersec` (audit) |
| Feature UX landing page | `/marketing` + `/growth` |
| Feature terrain (pose, GPS) | `/ops` |
| Bug prod signalé par utilisateur | `/support` → `/sourcier` |

---

## Checklist qualité livrable

- [ ] Chaque feature est scorée ICE avant d'entrer dans un sprint
- [ ] Chaque user story a ses critères d'acceptation et sa définition of done
- [ ] La North Star Metric impactée est identifiée
- [ ] Mobile first : wireframe ou spec validée à 390px
- [ ] Aucune mention de fêtes religieuses dans les copies ou exemples
- [ ] Dette technique documentée dans le catalogue TECH-XXX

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
