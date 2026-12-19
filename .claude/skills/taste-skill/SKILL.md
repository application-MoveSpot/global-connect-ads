# Skill : Goût Design & Direction Artistique Anti-Cliché — MoveSpot

Élever le niveau esthétique de chaque écran MoveSpot au-delà du template générique.
Lis ce fichier avant de créer ou refondre un écran public, une landing, un dashboard ou un composant marketing.

---

## Identité visuelle MoveSpot

| Token | Valeur | Usage |
|---|---|---|
| Bleu nuit | `#08090F` | Fond principal dark, couleur signature |
| Orange vif | `#FF6B35` | CTA primaire, accent, highlights |
| Blanc cassé | `#F8F8F2` | Texte principal sur fond sombre |
| Gris moyen | `#9B9BAB` | Texte secondaire, borders subtiles |
| Orange pâle | `#FF6B3520` | Fond de badge/tag, hover states |
| Vert succès | `#22C55E` | Validé, payé, approuvé |
| Ambre | `#F59E0B` | En cours, en attente |

**Typographie** : titres → `Space Grotesk` (bold/semibold, condensé), corps → `Inter` (regular/medium).

---

## Principes de composition

### Respiration avant tout
- Sections publiques : `py-24` minimum entre les blocs
- Cards : `p-6` ou `p-8`, jamais `p-4` sur desktop
- Espacement section → titre → contenu : toujours décroissant (`gap-8` → `gap-4` → `gap-2`)

### Hiérarchie éditoriale
Chaque page a **une seule idée dominante** par section. La formule :
1. Chiffre ou claim fort (grand, gras, orange ou blanc)
2. Sous-titre explicatif (gris, léger)
3. CTA unique et évident

```tsx
// Section hero MoveSpot — anti-générique
<section className="min-h-[90vh] flex flex-col justify-center bg-[#08090F]">
  <p className="text-orange-400 text-sm font-semibold tracking-widest uppercase mb-4">
    Publicité mobile GPS · Guadeloupe & France
  </p>
  <h1 className="font-display text-6xl md:text-8xl font-bold text-white leading-none">
    Chaque km<br/>devient un euro.
  </h1>
  <p className="mt-6 text-xl text-[#9B9BAB] max-w-lg">
    MoveSpot connecte annonceurs et propriétaires de véhicules
    via un réseau publicitaire géolocalisé en temps réel.
  </p>
</section>
```

### Typographie expressive
- Titres de section : `font-display text-4xl md:text-5xl font-bold` (jamais `text-2xl` pour une section publique)
- Claims chiffrés : toujours en grand (`text-5xl` ou `text-7xl`), avec l'unité plus petite (`text-2xl`)
- Sous-titres : `text-muted-foreground` (jamais `text-gray-500` directement)

---

## Ce qu'il faut éviter (rendus génériques IA)

| Anti-pattern | Alternative MoveSpot |
|---|---|
| Grid 3 colonnes avec icônes rondes bleues et titre + description | Bloc asymétrique avec grand chiffre + texte court + photo véhicule |
| Bouton "En savoir plus" gris en bas de section | CTA orange avec verbe d'action spécifique : "Voir ma zone de couverture" |
| Hero avec image stock souriant generique | Véhicule branded MoveSpot en situation réelle, Guadeloupe |
| Gradient violet-rose | Bleu nuit + orange uniquement |
| Carte avec `shadow-xl rounded-2xl` sur fond blanc | Carte border `border-white/10` sur fond sombre ou surface subtile |
| Testimonials avec avatars placeholder | Chiffres vérifiables + ville (ex. "49 €/jour — Pointe-à-Pitre") |
| Prix en "À partir de..." | Fourchette concrète : "25 € → 49 €/jour/véhicule" |

---

## Dashboard & espace connecté

Dans les espaces connectés, l'esthétique est **fonctionnelle et calme** :
- Fond : `bg-background` (jamais bleu nuit sur toute la surface)
- Accentuation limitée : orange uniquement pour les KPIs importants et les CTA
- Cards : fond `bg-card` avec `border border-border`, radius `rounded-xl`
- Pas de gradient dans les dashboards — clarté et lisibilité avant tout

---

## Illustrations & assets

- **Photos** : véhicules réels avec covering visible, en contexte Guadeloupe (Jarry, Baie-Mahault, Pointe-à-Pitre)
- **Icônes** : lucide-react uniquement, cohérence de taille stricte
- **Pas d'illustration SVG générique** (undraw, etc.) sur les pages principales
- **Maps** : toujours Mapbox avec style sombre `mapbox://styles/mapbox/dark-v11`

---

## Checklist avant livraison d'un écran public
- [ ] Aucun gradient violet/rose/générique
- [ ] Palette limitée à 3 couleurs max par section
- [ ] Au moins un élément typographique "signature" (grand titre, chiffre fort)
- [ ] Photo ou visuel ancré dans le monde réel MoveSpot (véhicule, Guadeloupe)
- [ ] CTA avec verbe d'action spécifique au contexte
- [ ] Respiration `py-20` minimum entre les sections publiques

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
