# Skill : Finition & Polish Interface — Zéro Défaut — MoveSpot

Standard d'exigence maximal appliqué à chaque écran MoveSpot.
Lis ce fichier avant de valider un composant UI comme "terminé".

---

## Principe directeur

Une interface est finie quand **il n'y a plus rien à enlever**, pas quand il n'y a plus rien à ajouter.
Chaque pixel doit être justifié. Chaque état doit être pensé.

---

## 1. Alignement & espacement

### Grille
- Espacement de base : multiples de `4px` uniquement (`gap-1`, `gap-2`, `gap-4`, `gap-6`, `gap-8`…)
- Marges de page : `px-4` mobile → `px-6` tablette → `px-8` desktop (jamais <16px)
- Largeurs maximales : contenus = `max-w-2xl`, formulaires = `max-w-md`, tableaux = `max-w-5xl`

### Alignement
- Texte toujours aligné sur la grille de 4px.
- Icônes lucide-react : taille cohérente par contexte (`h-4 w-4` inline, `h-5 w-5` bouton, `h-6 w-6` standalone)
- Labels de formulaire : `mb-1.5` sous le label, `mt-0.5` pour les hints

### Anti-patterns à corriger immédiatement
```
❌ px-3 py-1 sur un bouton important → ✅ px-4 py-2 minimum
❌ gap-3 dans une grille → ✅ gap-4
❌ text-[13px] → ✅ text-sm (14px)
❌ rounded-[6px] → ✅ rounded-lg (8px)
```

---

## 2. Hiérarchie visuelle

Chaque page doit avoir **exactement** :
- 1 titre H1 (page) ou équivalent visuel dominant
- 1–3 actions primaires visibles sans scroll
- 0 bouton primaire concurrent sur le même viewport

```tsx
// Hiérarchie boutons MoveSpot
<button className="bg-primary text-primary-foreground">   {/* Primaire — 1 max */}
<button className="border border-primary text-primary">   {/* Secondaire */}
<button className="text-muted-foreground hover:text-foreground"> {/* Tertiaire */}
```

---

## 3. États obligatoires — aucun état manquant admis

### Loading
```tsx
// Skeleton > Spinner pour les listes
<div className="animate-pulse rounded-xl bg-muted h-24 w-full" />
// Spinner pour les actions
<Loader2 className="h-4 w-4 animate-spin" />
```

### Empty state
```tsx
// Toujours illustré et actionnable
<div className="flex flex-col items-center gap-3 py-16 text-center">
  <IconRelevant className="h-10 w-10 text-muted-foreground/40" />
  <p className="text-sm text-muted-foreground">Aucune campagne pour l'instant.</p>
  <Button size="sm">Créer ma première campagne</Button>
</div>
```

### Error
```tsx
<div className="rounded-lg bg-destructive/10 border border-destructive/30 p-4 text-sm text-destructive">
  {message}
</div>
```

### Disabled
- `disabled:opacity-60 disabled:cursor-not-allowed` sur tous les boutons
- Jamais masquer un bouton désactivé — le griser suffit

---

## 4. Contrastes WCAG AA

- Texte normal : ratio ≥ **4.5:1**
- Texte large (18px+) : ratio ≥ **3:1**
- UI interactive (bordures de focus, icônes) : ratio ≥ **3:1**

Combinaisons MoveSpot validées :
| Foreground | Background | Ratio | Usage |
|---|---|---|---|
| `#F8F8F2` | `#08090F` | 16.4:1 | Texte principal dark |
| `#FF6B35` | `#08090F` | 5.8:1 | Accent orange dark |
| `#1A1A2E` | `#FFFFFF` | 15.2:1 | Texte principal light |

Vérifier via `npx @accessibility/checker` ou axe DevTools avant chaque PR.

---

## 5. Vérification mobile `375px`

Checklist obligatoire à 375×812 (iPhone SE) :

- [ ] Aucun texte tronqué (`truncate` → vérifier que c'est voulu)
- [ ] Aucune rangée horizontale qui déborde (`overflow-x: hidden` sur body)
- [ ] Boutons ≥ 44×44px zone tactile (`min-h-[44px]`)
- [ ] Formulaires : champs pleine largeur (`w-full`)
- [ ] Modales : largeur `w-full max-w-sm mx-4` ou `bottom-sheet`
- [ ] Tables → scroll horizontal `overflow-x-auto` dans un container

---

## 6. Typographie

```
H1 : text-3xl font-bold font-display (32px)
H2 : text-2xl font-bold (24px)
H3 : text-xl font-semibold (20px)
Corps : text-sm (14px) ou text-base (16px)
Label : text-xs uppercase tracking-wide font-semibold text-muted-foreground
Hint : text-xs text-muted-foreground
```

Jamais de `text-xs` pour du contenu principal. Jamais de `font-light` sur fond coloré.

---

## Checklist finale avant PR
- [ ] Mobile 375px : zéro overflow, zéro texte tronqué non-voulu
- [ ] Tous les états (loading / empty / error / disabled) implémentés
- [ ] Contrastes WCAG AA validés pour les nouvelles couleurs
- [ ] Aucun `px-3` ou `gap-3` isolé (multiples de 4 uniquement)
- [ ] 1 seul bouton primaire par viewport
- [ ] Icons : taille cohérente avec le contexte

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
