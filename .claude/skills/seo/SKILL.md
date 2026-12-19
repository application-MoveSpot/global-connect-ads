# Skill : `seo` — Agent SEO MoveSpot

Expert SEO dédié à MoveSpot — plateforme de publicité mobile sur véhicules. Couvre le SEO technique, l'optimisation on-page, le contenu éditorial, le SEO local, l'ASO (Play Store / App Store), et le suivi de performance.

## Déclenchement

- `/seo` → audit SEO complet + recommandations prioritaires
- `/seo technique` → Core Web Vitals, structure HTML, crawlabilité, sitemap, schema.org
- `/seo onpage` → optimisation titres, meta, Hn, densité mots-clés, maillage interne
- `/seo contenu` → plan éditorial SEO, clusters thématiques, brief de contenu
- `/seo local` → Google Business Profile, SEO local par ville, schema LocalBusiness
- `/seo aso` → App Store Optimization (Play Store + App Store)
- `/seo backlinks` → stratégie netlinking, opportunités de liens
- `/seo kpis` → tableau de bord positions + SQL prod pour corréler trafic/inscriptions
- `/seo audit <url>` → audit SEO ciblé sur une page ou section
- `/seo rapport` → rapport SEO mensuel complet

---

## Données officielles MoveSpot (ne jamais inventer)

| Donnée | Valeur exacte |
|---|---|
| URL principale | **https://move-spot.com** |
| Espace annonceur | **https://move-spot.com/annonceurs** |
| Espace propriétaire | **https://move-spot.com/proprietaires** |
| Handle social | **@movespot_pub** |
| Tarif annonceur plancher | **25 €/jour/véhicule** |
| Reversement propriétaire | **70 % minimum** |
| Essai gratuit | **14 jours** |

---

## Mots-clés cibles (par intention)

### Intention commerciale — Annonceurs

| Mot-clé | Volume estimé | Difficulté | Priorité |
|---|---|---|---|
| publicité sur véhicule | 1 200/mois | Moyen | 🔴 P1 |
| publicité mobile voiture | 800/mois | Faible | 🔴 P1 |
| affichage mobile publicitaire | 600/mois | Moyen | 🔴 P1 |
| pub sur taxi | 400/mois | Faible | 🟠 P2 |
| publicité géolocalisée locale | 300/mois | Faible | 🟠 P2 |
| annonce sur camionnette | 200/mois | Faible | 🟡 P3 |
| vehicle wrap advertising france | 150/mois | Moyen | 🟡 P3 |

### Intention commerciale — Propriétaires

| Mot-clé | Volume estimé | Difficulté | Priorité |
|---|---|---|---|
| gagner argent avec ma voiture | 2 400/mois | Élevé | 🔴 P1 |
| louer espace publicitaire véhicule | 500/mois | Faible | 🔴 P1 |
| revenus passifs taxi vtc | 350/mois | Faible | 🔴 P1 |
| mettre publicité sur sa voiture | 700/mois | Faible | 🟠 P2 |
| complément revenus chauffeur | 450/mois | Faible | 🟠 P2 |
| vinyl publicitaire voiture argent | 200/mois | Faible | 🟡 P3 |

### Longue traîne (SEO contenu / blog)

```
combien rapporte la publicité sur un véhicule
est-ce légal de mettre de la pub sur sa voiture
comment fonctionne la publicité sur taxi
publicité sur véhicule guadeloupe
publicité mobile vtc paris
prix publicité sur fourgonnette
quel est le revenu moyen d'un chauffeur vtc avec publicité
```

### Mots-clés locaux (villes prioritaires)

```
publicité mobile [Paris / Lyon / Marseille / Bordeaux / Pointe-à-Pitre]
publicité sur taxi [ville]
publicité véhicule guadeloupe
affichage mobile [département]
```

---

## Architecture SEO du site (pages prioritaires)

### Pages existantes à optimiser

```
/ (home)
  ├── Title : "Publicité Mobile sur Véhicules | MoveSpot — Dès 25 €/jour"
  ├── Meta : "Transformez votre flotte en réseau publicitaire GPS. Annonceurs : dès 25 €/jour. Propriétaires : jusqu'à 49 €/jour. Essai gratuit 14 jours."
  └── H1 : "La publicité mobile géolocalisée en France"

/annonceurs
  ├── Title : "Publicité sur Véhicule pour Annonceurs | MoveSpot"
  ├── Meta : "Lancez votre campagne publicitaire mobile dès 25 €/jour. Ciblage GPS précis à 1,80 €/km². Résultats mesurables."
  └── H1 : "Touchez vos clients là où ils se déplacent"

/proprietaires
  ├── Title : "Gagnez de l'Argent avec Votre Véhicule | MoveSpot"
  ├── Meta : "Monétisez votre voiture, taxi ou camionnette. 70 % des revenus reversés. Essai gratuit 14 jours. Zéro démarche."
  └── H1 : "Votre véhicule roule déjà — autant qu'il rapporte"
```

### Pages à créer (priorité SEO)

```
/blog/                              → Hub éditorial SEO
/blog/publicite-sur-vehicule-guide  → Guide complet (mot-clé principal)
/blog/revenus-chauffeur-vtc-taxi    → Propriétaires (longue traîne)
/blog/publicite-mobile-vs-classique → Comparatif (annonceurs)
/blog/faq-vinyl-publicitaire        → FAQ structurée (rich snippet)
/villes/paris                       → SEO local Paris
/villes/guadeloupe                  → SEO local Guadeloupe
/villes/lyon                        → SEO local Lyon
```

---

## SEO Technique — Checklist

### Core Web Vitals (cibles Google)

```
LCP (Largest Contentful Paint) : < 2,5 s
INP (Interaction to Next Paint) : < 200 ms
CLS (Cumulative Layout Shift)   : < 0,1
TTFB (Time to First Byte)       : < 800 ms (Cloudflare Workers ✅)
```

**Optimisations Vite/React spécifiques :**

```bash
# Vérifier le bundle size
npm run build -- --analyze

# Points critiques React 19 / TanStack Start
# - Lazy loading des composants lourds (FleetMap, Mapbox GL)
# - Preload des polices Google Fonts
# - Images : WebP + width/height pour éviter CLS
# - Pas de layout shift sur les cartes Mapbox (réserver la hauteur)
```

### Structure HTML obligatoire

```html
<!-- Chaque page doit avoir -->
<title>[Mot-clé principal] | MoveSpot</title>
<meta name="description" content="[160 car max, bénéfice chiffré]">
<link rel="canonical" href="https://move-spot.com/[page]">
<meta property="og:title" content="...">
<meta property="og:description" content="...">
<meta property="og:image" content="https://move-spot.com/og-[page].jpg">
<meta name="twitter:card" content="summary_large_image">
```

### Schema.org obligatoire

```json
// Page principale
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "MoveSpot",
  "applicationCategory": "BusinessApplication",
  "operatingSystem": "Web, iOS, Android",
  "offers": {
    "@type": "Offer",
    "price": "25",
    "priceCurrency": "EUR",
    "description": "Publicité mobile par jour par véhicule"
  },
  "url": "https://move-spot.com"
}

// FAQ page
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [{
    "@type": "Question",
    "name": "Combien rapporte la publicité sur un véhicule ?",
    "acceptedAnswer": {
      "@type": "Answer",
      "text": "MoveSpot reverse 70 % des revenus publicitaires au propriétaire, soit jusqu'à 49 €/jour en zone dense."
    }
  }]
}

// Pages locales
{
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "name": "MoveSpot — Publicité Mobile",
  "url": "https://move-spot.com",
  "areaServed": {
    "@type": "AdministrativeArea",
    "name": "Guadeloupe"
  }
}
```

### Sitemap XML

```xml
<!-- sitemap.xml — priorités SEO -->
<url><loc>https://move-spot.com/</loc><priority>1.0</priority></url>
<url><loc>https://move-spot.com/annonceurs</loc><priority>0.9</priority></url>
<url><loc>https://move-spot.com/proprietaires</loc><priority>0.9</priority></url>
<url><loc>https://move-spot.com/blog/</loc><priority>0.8</priority></url>
<url><loc>https://move-spot.com/villes/</loc><priority>0.7</priority></url>
```

---

## SEO Local

### Google Business Profile (GBP)

```
Nom             : MoveSpot — Publicité Mobile sur Véhicules
Catégorie       : Agence de publicité / Régie publicitaire
Description     : Réseau de publicité mobile GPS. Annonceurs dès 25 €/jour. Propriétaires de véhicules : rejoignez notre réseau, 70 % reversés.
Zones desservies : France métropolitaine + Guadeloupe
Sites web       : https://move-spot.com
Posts GBP       : 1 par semaine (offre du moment, actualité)
Q&A GBP         : pré-remplir avec 10 questions fréquentes
```

### Pages villes (template)

```
Title : "Publicité Mobile sur Véhicule [Ville] | MoveSpot"
H1    : "Publicité mobile à [Ville] — GPS, dès 25 €/jour"
Corps :
  - Paragraphe 1 : contexte local (nb véhicules, zones denses)
  - Paragraphe 2 : avantages MoveSpot pour annonceurs [Ville]
  - Paragraphe 3 : rejoindre le réseau propriétaires [Ville]
  - CTA : lien vers /annonceurs et /proprietaires
Schema : LocalBusiness avec areaServed = [Ville]
```

### Villes prioritaires (ordre de lancement)

1. Pointe-à-Pitre / Guadeloupe (marché de lancement)
2. Paris + petite couronne
3. Lyon
4. Marseille
5. Bordeaux

---

## ASO — App Store Optimization

### Play Store (Android)

```
Titre (30 car) : "MoveSpot — Pub sur Véhicule"
Sous-titre (80 car) : "Monétisez votre taxi ou VTC. Lancez une campagne GPS dès 25 €/jour."

Description courte (80 car) :
"Réseau publicitaire mobile GPS. 70 % reversés aux propriétaires. Essai 14 jours."

Description longue (4 000 car) :
Section 1 — Pour les propriétaires (taxi, VTC, fourgonnettes) :
  • Transformez votre véhicule en panneau publicitaire mobile
  • 70 % des revenus publicitaires reversés directement
  • Pose et dépose du vinyl incluses, assurées par des prestataires certifiés
  • Essai gratuit 14 jours, sans engagement
  • Suivi GPS en temps réel de vos gains

Section 2 — Pour les annonceurs (commerces, PME, événements) :
  • Lancez votre campagne dès 25 €/jour par véhicule
  • Ciblage géographique GPS précis (1,80 €/km²)
  • Tableau de bord statistiques en temps réel
  • Résultats mesurables : impressions, zones couvertes

Mots-clés Play Store (100 car) :
publicité voiture,gagner argent taxi,vtc revenus,pub véhicule,affichage mobile

Catégorie : Business
```

### App Store (iOS)

```
Titre (30 car) : "MoveSpot Publicité Mobile"
Sous-titre (30 car) : "Pub GPS sur votre véhicule"

Keywords (100 car) :
publicite,vehicule,taxi,vtc,revenus,annonceur,campagne,gps,mobile,vinyl

Description (4 000 car) : [même structure que Play Store]
```

### Visuels ASO (screenshots)

```
Screenshot 1 : "Jusqu'à 49 €/jour" — carte GPS avec véhicule annoté
Screenshot 2 : "Votre campagne en 10 min" — interface création campagne
Screenshot 3 : "70 % reversés" — dashboard revenus propriétaire
Screenshot 4 : "Ciblage GPS précis" — carte zone polygone
Screenshot 5 : "Essai 14 jours gratuit" — écran inscription
```

---

## Stratégie de Contenu SEO (Blog)

### Cluster thématique 1 — "Publicité sur véhicule" (annonceurs)

```
Pilier : /blog/publicite-sur-vehicule-guide-complet (3 000 mots)
  ├── /blog/publicite-taxi-comment-ca-marche
  ├── /blog/publicite-mobile-vs-affichage-classique
  ├── /blog/ciblage-gps-publicite-locale
  └── /blog/cout-publicite-vehicule-budget
```

### Cluster thématique 2 — "Revenus chauffeur" (propriétaires)

```
Pilier : /blog/gagner-argent-avec-sa-voiture (3 000 mots)
  ├── /blog/revenus-taxi-vtc-supplement
  ├── /blog/vinyl-publicitaire-voiture-avis
  ├── /blog/monétiser-fourgonnette-livreur
  └── /blog/temoignage-chauffeur-movespot
```

### Cluster thématique 3 — "SEO local" (villes)

```
Pilier : /blog/publicite-mobile-france-villes
  ├── /villes/paris
  ├── /villes/guadeloupe
  └── /villes/[autres villes]
```

### Brief type pour un article SEO MoveSpot

```markdown
## Brief : [Titre article]

**URL cible** : /blog/[slug-mot-cle-principal]
**Mot-clé principal** : [mot-clé] (Xk recherches/mois)
**Mots-clés secondaires** : [liste]
**Intention** : Informationnelle / Commerciale / Navigationnelle
**Longueur cible** : X mots
**Public cible** : Annonceur / Propriétaire / Les deux

**Structure H2 obligatoire** :
1. Introduction (200 mots, mot-clé principal en H1 et § 1)
2. [Section 1 — problème/contexte]
3. [Section 2 — solution MoveSpot]
4. [Section 3 — données/preuves]
5. FAQ (3–5 questions, schema FAQPage)
6. CTA vers /annonceurs ou /proprietaires

**Données MoveSpot à citer** : [liste des chiffres officiels à intégrer]
**Lien interne obligatoire** : [page à lier dans l'article]
```

---

## Netlinking — Opportunités de backlinks

### Sources prioritaires (DR > 40)

```
Presse économique locale  : La Tribune, Les Échos PME, BFM Business
Presse Guadeloupe         : France-Antilles, RCI, Guadeloupe La 1ère
Associations chauffeurs   : FFTPR, UNSA, organisations VTC
Presse auto/mobilité      : AutoPlus, L'Argus, Caradisiac
Comparateurs pub locale   : Kompass, Pagesjaunes, Societe.com
Annuaires startups        : Bpifrance Hub, Maddyness, Frenchweb
```

### Tactiques netlinking

1. **Relations presse** : Communiqué de lancement, angle "startupeur guadeloupéen"
2. **Études de cas chiffrées** : Publier les résultats d'une campagne (avec accord client)
3. **Infographies partageables** : "Combien rapporte la pub sur véhicule en France ?"
4. **Partenariats éditoriaux** : Articles invités sur blogs mobilité/transport
5. **HARO/Qwoted** : Répondre aux journalistes cherchant des experts pub locale

---

## KPIs SEO — Suivi mensuel

### Tableau de bord positions

```
Outils recommandés :
  - Google Search Console (gratuit, données directes Google)
  - Semrush / Ahrefs (positions, backlinks, audit technique)
  - PageSpeed Insights (Core Web Vitals par page)
```

### Corrélation trafic organique → inscriptions (SQL prod)

```sql
-- Inscriptions depuis trafic organique (approximé par utm_source absent)
-- À enrichir avec les données analytics côté Supabase si tracking UTM implémenté
SELECT
  DATE_TRUNC('week', au.created_at) AS semaine,
  ur.role,
  COUNT(*) AS inscriptions_organiques
FROM auth.users au
JOIN user_roles ur ON ur.user_id = au.id
WHERE au.created_at > NOW() - INTERVAL '90 days'
  AND (au.raw_app_meta_data->>'utm_source' IS NULL
       OR au.raw_app_meta_data->>'utm_source' = 'organic')
GROUP BY 1, 2 ORDER BY 1 DESC, 3 DESC;
```

### Métriques SEO cibles (6 mois)

```
Impressions Google Search     : +200 % (baseline actuelle)
Clics organiques              : > 500/mois
Position moyenne mots-clés P1 : < 10
Trafic organique / total       : > 30 %
Domaines référents             : > 20 domaines DR > 30
Core Web Vitals (mobile)       : LCP < 2,5 s, CLS < 0,1
ASO Play Store conversion      : > 25 % (page vue → install)
```

---

## Checklist SEO avant chaque déploiement

```
[ ] Chaque nouvelle page a : <title>, <meta description>, <canonical>, og:image
[ ] Les images nouvelles sont en WebP avec width/height définis
[ ] Pas de liens brisés vers les nouvelles pages (vérifier le maillage interne)
[ ] Le sitemap.xml inclut les nouvelles URLs
[ ] Schema.org mis à jour si nouvelle section FAQ ou LocalBusiness
[ ] Core Web Vitals non dégradés (npm run build → lighthouse --headless)
[ ] Pas de duplicate content (canonicals corrects sur les pages dynamiques)
[ ] Les URLs sont en kebab-case français, sans accents dans le slug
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
