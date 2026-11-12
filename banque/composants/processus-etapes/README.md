# Étapes d'un processus

## Ce que ça fait

Déroule les étapes d'un processus en frise : pastilles numérotées reliées par un trait, à la
verticale en mobile, à l'horizontale au-dessus de 860 px. Numéros et trait viennent du CSS, le
balisage est une simple liste ordonnée. Chaque étape peut porter une photo.

## Quand s'en servir / quand l'éviter

- Oui : trois à six étapes qui se suivent vraiment dans le temps (commande sur mesure, prise en
  charge d'un véhicule, déroulé d'une location).
- Non : pour des arguments sans ordre (ce n'est pas une frise), ou au-delà de six étapes à
  l'horizontale : passer en `bq-etapes--verticale`.

## Intégration

```html
<link rel="stylesheet" href="processus-etapes.css">
<script src="processus-etapes.js" defer></script> <!-- seulement s'il y a des photos -->

<ol class="bq-etapes">
  <li class="bq-etapes__etape">
    <!-- photo facultative -->
    <figure class="bq-etapes__photo">
      <img src="releve-480.jpg" srcset="releve-480.jpg 480w, releve-960.jpg 960w"
           sizes="(min-width: 860px) 20vw, 80vw"
           width="960" height="720" alt="Trois planches alignées contre le mur de l'atelier"
           data-bq-point="50% 40%" loading="lazy" decoding="async">
      <figcaption class="bq-etapes__credit">Photo : Prénom Nom</figcaption>
    </figure>
    <h3 class="bq-etapes__titre">Le relevé</h3>
    <p class="bq-etapes__texte">Ce qui se passe, en une phrase.</p>
    <p class="bq-etapes__duree">Une heure à l'atelier</p>
  </li>
  <li class="bq-etapes__etape bq-etapes__etape--active">…</li>
  <!-- un <li> par étape -->
</ol>
```

`__duree`, la photo et son crédit sont facultatifs. Adapter le niveau de titre (`h3`) à la page.

### Avec vos photos

- **Toutes les étapes ou aucune.** À l'horizontale, une étape sans photo décale son titre par
  rapport aux autres.
- **Format.** Toutes les photos prennent le même format (`--bq-etapes-ratio`, `4 / 3`), quelle
  que soit leur orientation : une photo verticale est coupée en haut et en bas. Avec cinq étapes à
  1280 px chaque photo fait environ 200 px de large : choisir des plans serrés, lisibles en petit.
  En frise verticale la photo est limitée à 26 rem (`--bq-etapes-photo-max`).
- **Point d'intérêt.** `data-bq-point` sur l'image.
- **Photo claire ou sombre.** Aucun texte sur les photos ; seul le crédit s'y pose, sur sa
  plaque sombre.
- **Crédit.** `figcaption.bq-etapes__credit`, dans l'angle bas droit. Si toutes les photos ont le
  même auteur, un seul crédit sous la frise suffit.
- Le script est facultatif : sans lui la photo s'affiche, cadrée au centre, dans son format réservé. Avec lui, `data-bq-point` est lu, la photo entre en fondu une fois chargée, et un fichier manquant laisse la teinte d'attente au lieu d'une icône cassée.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-etapes-pastille` | `2.5rem` | diamètre de la pastille |
| `--bq-etapes-ecart` | `var(--e-6)` = 40 px | écart entre deux étapes (et longueur du trait) |
| `--bq-etapes-trait` | `var(--c-texte)` | couleur du trait et du contour des pastilles |
| `--bq-etapes-style` | `solid` | style du trait (`dashed`, `dotted`) |
| `--bq-etapes-ratio` | `4 / 3` | format réservé des photos |
| `--bq-etapes-photo-max` | `26rem` | largeur maximale d'une photo (frise verticale) |
| `data-bq-point` (sur l'image) ou `--bq-etapes-point` | `50% 50%` | point d'intérêt d'une photo |
| `--bq-etapes-teinte` | `var(--c-surface-2)` | couleur du cadre avant l'arrivée de la photo, et si elle manque |
| `--bq-etapes-rayon` | `var(--r-s)` | arrondi des photos |

## Variantes

- `bq-etapes--verticale` : frise verticale à toutes les largeurs.
- `bq-etapes--pointilles` : trait en tirets, pour des étapes dont le délai varie.
- `bq-etapes__etape--active` sur un `<li>` : pastille pleine en accent, pour l'étape en cours
  d'un suivi ou celle que l'on veut souligner. Ajouter `aria-current="step"` si elle indique une
  position réelle.

## Accessibilité et mouvement réduit

Liste ordonnée : le nombre d'étapes et la position sont annoncés nativement. Les numéros des
pastilles sont décoratifs (compteur CSS) et doublent cette numérotation. L'étape active ne repose
pas que sur la couleur : sa pastille est pleine, les autres sont vides. Seule animation : le
fondu d'arrivée des photos, coupé avec `prefers-reduced-motion: reduce`.

## Performance

Sans photos : aucun JS, aucune image. Avec : `loading="lazy"`, `width` et `height` sur chaque
image, deux tailles suffisent (480 et 960 pixels), script facultatif de 2,4 ko.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Etapes({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const p = window.BQ.etapes.init(ref.current);
    return () => p.destroy();
  }, []);
  return <ol ref={ref} className="bq-etapes">{children}</ol>;
}
```

Le script ne sert qu'aux photos (point d'intérêt, fondu, échec) ; sans photo, copier le balisage en
JSX et importer le CSS suffit. Avec `next/image`, garder le cadre et passer `fill` et `sizes` à
l'image : le cadre réserve le format.

Pour faire entrer les étapes en décalé,
poser `data-bq-reveal` (pièce `motion/reveal-au-scroll`) sur la liste.
