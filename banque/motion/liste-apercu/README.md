# Liste à aperçu flottant

## Ce que ça fait

Une liste de projets ou de prestations en grandes lignes de texte : au survol d'une ligne, un
aperçu flottant suit le curseur avec inertie et change d'image d'une ligne à l'autre. Au clavier,
l'aperçu se pose à côté de la ligne qui a le focus.

## Quand s'en servir / quand l'éviter

- Oui : index de projets d'un portfolio, liste de prestations, carte de plats ou de thés quand le
  texte prime et que l'image vient en complément.
- Non : quand l'image est l'information principale (préférer une grille), pour plus d'une douzaine
  de lignes, quand les lignes font moins de 48 px de haut (l'aperçu clignote d'une ligne à
  l'autre).

## Intégration

```html
<link rel="stylesheet" href="liste-apercu.css">
<script src="liste-apercu.js" defer></script>

<ul class="bq-apercu" data-bq-apercu>
  <li>
    <a class="bq-apercu__ligne" href="/prestations/lavage">
      <span class="bq-apercu__titre">Lavage à la main</span>
      <span class="bq-apercu__detail">une demi-journée</span>
      <span class="bq-apercu__visuel" aria-hidden="true"><img src="lavage.jpg" alt=""></span>
    </a>
  </li>
  …
</ul>
```

Le contenu de `.bq-apercu__visuel` (image, SVG, vidéo muette) est copié dans l'aperçu. Une ligne
sans visuel affiche un aperçu vide de la couleur `--c-surface-2`.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-apercu-inertie` | `0.14` | suivi du curseur : plus bas, plus de retard (0.02 à 1) |
| `data-bq-apercu-decalage` | `24` | écart en px entre le curseur et l'aperçu |
| `data-bq-apercu-rotation` | `4` | inclinaison maximale en degrés pendant le déplacement (0 pour aucune) |
| `--bq-apercu-largeur` | `clamp(200px, 24vw, 340px)` | largeur de l'aperçu flottant |
| `--bq-apercu-ratio` | `4 / 5` | proportions de l'aperçu et des vignettes |
| `--bq-apercu-rayon` | `var(--r-m)` | arrondi de l'aperçu |
| `--bq-apercu-vignette` | `72px` | largeur de la vignette en ligne (tactile, sans JS) |
| `--bq-apercu-marge` | `var(--e-5)` | marge verticale d'une ligne |
| `--bq-apercu-retrait` | `0.45` | opacité des lignes non survolées |
| `--bq-apercu-z` | `40` | niveau d'empilement de l'aperçu |

Les trois premiers existent aussi en options : `BQ.apercu.init(el, { inertie, decalage, rotation })`.
`--bq-apercu-largeur`, `--bq-apercu-ratio`, `--bq-apercu-rayon` et `--bq-apercu-z` se posent sur
`:root` (l'aperçu est créé dans `<body>`, hors de la liste).

## Variantes

- Paysage : `:root { --bq-apercu-ratio: 3 / 2; --bq-apercu-largeur: 380px; }`.
- Sans inclinaison, suivi serré : `data-bq-apercu-rotation="0" data-bq-apercu-inertie="0.3"`.
- Sans effacement des autres lignes : `--bq-apercu-retrait: 1`.

## Accessibilité et mouvement réduit

Les lignes sont de vrais liens, l'aperçu est décoratif (`aria-hidden`, aucun clic capté). Au
clavier, l'aperçu apparaît posé à droite de la ligne focalisée et suit le défilement. Avec
`prefers-reduced-motion: reduce`, il ne suit plus le curseur : il se pose à côté de la ligne
survolée, sans transition. Au tactile et sans JS, chaque ligne garde sa vignette.

## Performance

La boucle `requestAnimationFrame` n'écrit qu'un `transform` et s'arrête quand l'aperçu a rejoint
le curseur ou qu'il est masqué. Les dimensions de l'aperçu sont lues à l'entrée dans la liste, pas
pendant le suivi. Trois écouteurs délégués sur la liste, aucun par ligne.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function ListeApercu({ lignes }) {
  const ref = useRef(null);
  useEffect(() => {
    const a = window.BQ.apercu.init(ref.current);
    return () => a.destroy();
  }, [lignes]);
  return (
    <ul ref={ref} className="bq-apercu" data-bq-apercu>
      {lignes.map((l) => (
        <li key={l.href}>
          <a className="bq-apercu__ligne" href={l.href}>
            <span className="bq-apercu__titre">{l.titre}</span>
            <span className="bq-apercu__visuel" aria-hidden="true"><img src={l.image} alt="" /></span>
          </a>
        </li>
      ))}
    </ul>
  );
}
```

Les visuels sont clonés à l'initialisation : garder `lignes` dans les dépendances de l'effet.
