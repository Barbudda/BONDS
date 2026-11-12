# Traînée d'images

## Ce que ça fait

Quand la souris traverse la zone, une image apparaît sous le curseur tous les 90 px parcourus,
dérive un peu dans le sens du geste puis s'efface. Les images tournent en boucle et les éléments
sont recyclés (pool fixe).

## Quand s'en servir / quand l'éviter

- Oui : un hero de portfolio ou de collection (les thés de la saison, les planches de l'année), une
  section « réalisations » où l'on veut montrer beaucoup sans grille.
- Non : sur une zone qui contient des champs ou beaucoup de liens (les images passent par-dessus),
  pour montrer un contenu que l'utilisateur doit pouvoir examiner (il disparaît en une seconde),
  plus d'une fois par page.

## Intégration

```html
<link rel="stylesheet" href="traine-images.css">
<script src="traine-images.js" defer></script>

<section data-bq-traine>
  <h2>Récoltes de printemps</h2>
  <ul data-bq-traine-images aria-label="Aperçu des thés de la saison">
    <li><img src="sencha.jpg" alt="Feuilles de sencha"></li>
    <li><img src="matcha.jpg" alt="Bol de matcha"></li>
    <li><img src="oolong.jpg" alt="Oolong roulé"></li>
  </ul>
</section>
```

Chaque enfant de `[data-bq-traine-images]` est une image de la traînée (un `<img>`, un `<svg>` ou
un bloc). Pour garder un titre lisible au-dessus des images : `position: relative; z-index: 1` sur
ce titre.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-traine-seuil` | `90` | distance en px entre deux apparitions |
| `data-bq-traine-duree` | `900` | durée de vie d'une image, en ms |
| `data-bq-traine-pool` | `8` | nombre d'éléments recyclés (au moins le nombre d'images) |
| `data-bq-traine-rotation` | `8` | rotation aléatoire maximale, en degrés (0 pour aucune) |
| `data-bq-traine-derive` | `28` | glissement en px dans le sens du geste avant disparition |
| `--bq-traine-largeur` | `180px` | largeur d'une image |
| `--bq-traine-ratio` | `4 / 5` | proportions d'une image |
| `--bq-traine-rayon` | `var(--r-m)` | arrondi |
| `--bq-traine-debord` | `hidden` | `visible` pour laisser les images dépasser de la zone |
| `--bq-traine-z` | `0` | niveau de la couche d'images dans la zone |

Les mêmes réglages existent en options : `BQ.traine.init(el, { seuil, duree, pool, rotation, derive })`.

## Variantes

- Sobre : `data-bq-traine-rotation="0" data-bq-traine-seuil="140"`, images plus rares et droites.
- Dense : `data-bq-traine-seuil="50" data-bq-traine-pool="14" data-bq-traine-duree="1200"`.
- Petites vignettes carrées : `style="--bq-traine-largeur: 110px; --bq-traine-ratio: 1"`.

## Accessibilité et mouvement réduit

Les images sources restent dans le HTML avec leurs `alt` : c'est elles que lisent les lecteurs
d'écran, les copies animées sont `aria-hidden`. Avec `prefers-reduced-motion: reduce`, au tactile
et sans JS, la traînée n'existe pas et les sources s'affichent en bande statique sous le contenu.
La couche d'images ne capte aucun clic (`pointer-events: none`).

## Performance

Aucune boucle `requestAnimationFrame` : chaque apparition est une animation Web Animations sur
`transform` et `opacity`, que le navigateur fait tourner hors du fil principal. Le pool est créé
une fois ; la zone n'est mesurée qu'au moment d'une apparition, pas à chaque mouvement.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Traine({ children, images }) {
  const ref = useRef(null);
  useEffect(() => {
    const t = window.BQ.traine.init(ref.current);
    return () => t.destroy();
  }, []);
  return (
    <section ref={ref} data-bq-traine>
      {children}
      <ul data-bq-traine-images>
        {images.map((im) => <li key={im.src}><img src={im.src} alt={im.alt} /></li>)}
      </ul>
    </section>
  );
}
```

Le script clone les images à l'initialisation : si la liste change, appeler `destroy()` puis
`init()` (mettre `images` dans les dépendances de l'effet).
