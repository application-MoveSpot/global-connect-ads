# Skill : Animations & Micro-interactions UI — MoveSpot

Applique les principes d'animation d'Emil Kowalski à chaque composant React/Tailwind de MoveSpot.
Lis ce fichier avant d'écrire ou modifier toute transition, animation ou état interactif.

---

## Règles fondamentales

### 1. Propriétés animables uniquement
Animer **exclusivement** `transform` et `opacity`. Jamais `height`, `width`, `top`, `left`, `margin`, `padding` directement — ces propriétés déclenchent un reflow.

```css
/* ✅ */
transform: translateY(-4px); opacity: 0.9;
/* ❌ */
margin-top: -4px; height: 0px;
```

### 2. Courbes & durées
| Interaction | Durée | Easing |
|---|---|---|
| Hover / focus | 150 ms | `ease-out` |
| Entrée d'élément (fade-in) | 200 ms | `ease-out` |
| Modal / sheet ouverte | 250 ms | `cubic-bezier(0.16, 1, 0.3, 1)` (spring) |
| Modal / sheet fermée | 180 ms | `ease-in` |
| Toast / notification | 300 ms | spring (`stiffness:260, damping:20`) |
| Chargement → contenu | 200 ms | `ease-out` |

Tailwind : configurer ces valeurs dans `tailwind.config.ts` sous `transitionTimingFunction` et `transitionDuration`.

### 3. Retour tactile immédiat
Chaque bouton, carte cliquable et lien doit répondre en < 16 ms visuellement. Pattern Tailwind :

```tsx
// Bouton MoveSpot standard
className="active:scale-[0.97] transition-transform duration-150 ease-out"
// Carte campagne / brief
className="hover:-translate-y-1 hover:shadow-lg transition-all duration-200 ease-out"
```

### 4. `prefers-reduced-motion` — NON-NÉGOCIABLE
Toujours envelopper dans la media query. En Tailwind CSS 4 :

```tsx
// Via classe Tailwind
className="motion-safe:transition-transform motion-safe:duration-200"
// Via CSS global dans src/index.css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

### 5. Animations Framer Motion (si utilisé)
Préférer les variantes déclaratives. Ne jamais `animate` sur une propriété de layout.

```tsx
const variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.2, ease: "easeOut" } },
};
```

---

## Patterns MoveSpot spécifiques

### Entrée de liste (briefs, campagnes, véhicules)
```tsx
// Stagger sur les cartes de liste
{items.map((item, i) => (
  <div
    key={item.id}
    className="motion-safe:animate-fade-in-up"
    style={{ animationDelay: `${i * 40}ms` }}
  />
))}
```

### Bouton Stripe Checkout
Passe d'un état `idle → loading → success` sans saut de layout :
```tsx
<button className="relative overflow-hidden active:scale-[0.98] transition-transform duration-150">
  <span className={cn("transition-opacity duration-200", isPending ? "opacity-0" : "opacity-100")}>
    Payer {amount} €
  </span>
  {isPending && <Loader2 className="absolute inset-0 m-auto animate-spin h-5 w-5" />}
</button>
```

### Toast (sonner)
Laisser sonner gérer ses propres animations. Ne pas surcharger avec des classes Tailwind.

### Map Mapbox / Leaflet
Ne jamais animer le conteneur de la carte. Animer uniquement les éléments overlay (badges, popups) avec `transform`.

---

## Checklist avant commit
- [ ] Propriétés animées : uniquement `transform` et `opacity`
- [ ] `prefers-reduced-motion` respecté
- [ ] Durée ≤ 300 ms pour toute transition
- [ ] Boutons : `active:scale-[0.97]` ou équivalent
- [ ] Aucun reflow invisible (vérifier via DevTools Performance)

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
