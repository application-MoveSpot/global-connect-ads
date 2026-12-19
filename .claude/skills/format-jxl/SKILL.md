# Skill : Optimisation Médias & Format JPEG XL / WebP / AVIF — MoveSpot

Pipeline d'optimisation des visuels marketing, maquettes, photos de pose et assets UI.
Lis ce fichier avant d'ajouter, optimiser ou livrer tout fichier image dans le projet.

---

## Stratégie de format par cas d'usage

| Contenu | Format cible | Fallback 1 | Fallback 2 | Notes |
|---|---|---|---|---|
| Photos HD pose véhicule | JPEG XL `.jxl` | AVIF | WebP | Lossless ou q≥90 |
| Visuel marketing / flyer | JPEG XL `.jxl` | AVIF | WebP | Lossless pour textes |
| Logo / icône vectorielle | SVG inline | — | — | Jamais PNG pour logo |
| Capture UI / screenshot | AVIF | WebP | — | q=80 suffisant |
| OG image (1200×630) | WebP | JPEG | — | ≤ 150 KB obligatoire |
| Thumbnail campagne | AVIF | WebP | — | ≤ 50 KB |
| Vidéo courte (< 30s) | WebM/VP9 | MP4/H.265 | MP4/H.264 | |

---

## Élément `<picture>` — Pattern standard MoveSpot

```tsx
// Composant React réutilisable : src/components/ui/ResponsiveImage.tsx
interface ResponsiveImageProps {
  src: string;        // chemin de base sans extension
  alt: string;
  width: number;
  height: number;
  className?: string;
  priority?: boolean;
}

export function ResponsiveImage({ src, alt, width, height, className, priority }: ResponsiveImageProps) {
  return (
    <picture>
      <source srcSet={`${src}.jxl`} type="image/jxl" />
      <source srcSet={`${src}.avif`} type="image/avif" />
      <source srcSet={`${src}.webp`} type="image/webp" />
      <img
        src={`${src}.jpg`}
        alt={alt}
        width={width}
        height={height}
        className={className}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
      />
    </picture>
  );
}
```

---

## Commandes de conversion (CLI local)

```bash
# JPEG XL depuis JPEG/PNG (sans perte)
cjxl input.jpg output.jxl --lossless_jpeg=1

# JPEG XL avec compression haute qualité (photos)
cjxl input.jpg output.jxl -q 90 -e 7

# AVIF (fallback)
avifenc input.jpg output.avif --min 20 --max 35 --speed 6

# WebP (fallback)
cwebp -q 85 input.jpg -o output.webp

# Batch conversion dans public/marketing/
for f in public/marketing/*.jpg; do
  cjxl "$f" "${f%.jpg}.jxl" -q 90
  avifenc "$f" "${f%.jpg}.avif" --min 25 --max 40
  cwebp -q 82 "$f" -o "${f%.jpg}.webp"
done
```

---

## Contraintes réseau Guadeloupe (Mobile 4G)

- Budget de poids par page : **< 1 MB** total d'images above-the-fold
- Photos de pose (Supabase Storage) : servir via signed URL + paramètre `transform` Supabase si disponible
- OG images : ABSOLUMENT ≤ 150 KB (aperçu WhatsApp/Instagram sur 4G limitée)
- Lazy loading systématique sur toutes les images below-the-fold

---

## Supabase Storage — Naming convention

```
campaign-creatives/{userId}/creative/{missionId}/{timestamp}_{filename}.jxl
vehicles/{vehicleId}/photos/{position}_{timestamp}.jxl     // avant|arriere|conducteur|passager
marketing/flyers/{slug}-{locale}.jxl
```

---

## Seuils de qualité par contexte

| Contexte | JXL | AVIF | WebP | JPEG fallback |
|---|---|---|---|---|
| Photo de pose véhicule | lossless / q≥92 | q=85 | q=88 | q=90 |
| Visuel marketing HD | lossless | q=80 | q=85 | q=85 |
| Thumbnail / aperçu | q=75 | q=65 | q=72 | q=72 |
| OG image | q=85 | q=75 | q=80 | q=80 |

---

## Checklist avant commit d'un asset image
- [ ] Format JXL généré avec fallback AVIF + WebP
- [ ] Poids JXL < poids JPEG original (sinon utiliser lossless WebP)
- [ ] Alt text descriptif et non vide
- [ ] `loading="lazy"` sur les images below-the-fold
- [ ] `width` et `height` explicites (évite le CLS)
- [ ] OG image ≤ 150 KB
- [ ] Pas de PNG pour les photos (toujours JXL/AVIF/WebP)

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
