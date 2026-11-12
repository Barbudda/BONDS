# Rangées au scroll

## Ce que ça fait

Deux rangées (ou plus) de vraies photos qui glissent en sens opposés pendant que la page défile.
Chaque piste est dupliquée autant qu'il faut et la translation repliée sur sa longueur : jamais
de trou, quelle que soit la largeur de l'écran ou la longueur de la course.

## Quand s'en servir / quand l'éviter

- Oui : montrer beaucoup de photos d'un coup (l'atelier, les réalisations, l'épicerie) entre deux
  sections de texte ; transition visuelle après un hero.
- Non : des photos qu'on doit pouvoir regarder une par une (préférer une galerie) ; des liens
  importants dans les tuiles (les tuiles bougent, la cible fuit).

## Intégration

```html
<link rel="stylesheet" href="rangees-scroll.css">
<script src="rangees-scroll.js" defer></script>

<section class="bq-rangees" data-bq-rangees aria-label="Photos de l'atelier">
  <div class="bq-rangees__rangee">
    <ul class="bq-rangees__piste">
      <li class="bq-rangees__tuile">
        <img src="atelier-1-640.jpg"
             srcset="atelier-1-420.jpg 420w, atelier-1-640.jpg 640w, atelier-1-840.jpg 840w"
             sizes="(min-width: 1273px) 420px, (min-width: 667px) 33vw, 220px"
             width="1600" height="1066" alt="Pain de mousse sur les tréteaux" loading="lazy" decoding="async">
      </li>
      <!-- une dizaine de tuiles -->
    </ul>
  </div>
  <div class="bq-rangees__rangee" data-bq-rangees-sens="gauche">
    <ul class="bq-rangees__piste"> … </ul>
  </div>
</section>
```

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-rangees-vitesse` (section ou rangée) | `0.3` | px de glissement par px de défilement |
| `data-bq-rangees-sens` (rangée) | alterné : droite, gauche, … | sens de la rangée |
| `data-bq-rangees-decalage` (section ou rangée) | `200` | décalage de départ en px |
| `--bq-rangees-largeur` | `clamp(220px, 33vw, 420px)` | largeur d'une tuile (réglable par rangée) |
| `--bq-rangees-ratio` | `420 / 270` | ratio des tuiles |
| `--bq-rangees-rayon` | `16px` | arrondi des tuiles |
| `--bq-rangees-ecart` | `12px` | écart entre tuiles et entre rangées |
| `--bq-rangees-point` | `50% 50%` | cadrage des photos |
| `--bq-rangees-marge` | `--gouttiere` | marge des rangées défilables à la main |
| `data-bq-pilote="externe"` | seule | coupe l'écoute du scroll ; `el.bqPilote.progres(p)` pilote |

`p` vaut 0 quand le haut de la section entre en bas de l'écran et 1 quand son bas sort en haut ;
le glissement d'une rangée vaut `p x (hauteur d'écran + hauteur de section) x vitesse - décalage`.
Adapter `sizes` à `--bq-rangees-largeur` si elle change.

## Variantes

- Trois rangées ou plus : chacune son sens et sa vitesse (`data-bq-rangees-vitesse` par rangée).
- Petites tuiles carrées : `--bq-rangees-largeur: clamp(150px, 20vw, 260px); --bq-rangees-ratio: 1`.
- `bq-rangees__legende` : petit crédit posé sur une tuile.

## Accessibilité et mouvement réduit

Les copies de piste sont `aria-hidden`, leurs images ont `alt=""`, leurs liens sont hors
tabulation, et elles suivent les photos de l'original (`bq:photos`). En mouvement réduit et sans
JS, rien ne bouge : chaque rangée est une bande qu'on fait défiler à la main (aimantation douce),
et au clavier (focusable, `role="region"` et un nom).

## Performance

Une seule translation par rangée (`transform` sur un conteneur), une lecture de position par
image et seulement quand la section est à l'écran (IntersectionObserver + scroll passif + rAF).
Les mesures (longueur de piste, nombre de copies) se refont au redimensionnement uniquement.
Les photos arrivent en fondu une fois chargées ; une photo en échec laisse la teinte.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Rangees({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const r = window.BQ.rangees.init(ref.current);
    return () => r.destroy();
  }, []);
  return <section ref={ref} className="bq-rangees" data-bq-rangees>{children}</section>;
}
```

Le script déplace les pistes dans un conteneur et ajoute des copies : `destroy()` remet le DOM
dans son état d'origine, ce qui garde React cohérent au démontage.
