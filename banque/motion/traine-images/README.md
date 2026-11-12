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
    <li><img src="sencha-360.jpg" srcset="sencha-180.jpg 180w, sencha-360.jpg 360w, sencha-540.jpg 540w"
             sizes="108px" width="540" height="675" alt="Feuilles de sencha dans la main du producteur"
             loading="lazy" decoding="async"></li>
    <li><img src="matcha-360.jpg" srcset="matcha-180.jpg 180w, matcha-360.jpg 360w, matcha-540.jpg 540w"
             sizes="108px" width="540" height="675" alt="Bol de matcha vu de dessus"
             data-bq-point="50% 40%" loading="lazy" decoding="async"></li>
    <li><img src="oolong-360.jpg" srcset="oolong-180.jpg 180w, oolong-360.jpg 360w, oolong-540.jpg 540w"
             sizes="108px" width="540" height="675" alt="Oolong roulé dans sa boîte"
             loading="lazy" decoding="async"></li>
  </ul>
</section>
```

Chaque enfant de `[data-bq-traine-images]` est une photo de la traînée (`<img>`, `<picture>`, ou
un bloc qui en contient une). Pour garder un titre lisible au-dessus des photos :
`position: relative; z-index: 1` sur ce titre.

Variante sans repli visible : mettre les photos dans un gabarit. Rien n'est affiché ni téléchargé
au tactile, en mouvement réduit ou sans JS.

```html
<template data-bq-traine-images>
  <img src="sencha-360.jpg" srcset="sencha-180.jpg 180w, sencha-360.jpg 360w, sencha-540.jpg 540w"
       width="540" height="675" alt="">
  <img src="matcha-360.jpg" srcset="matcha-180.jpg 180w, matcha-360.jpg 360w, matcha-540.jpg 540w"
       width="540" height="675" alt="">
</template>
```

### Avec vos photos

- **Tailles** : une vignette fait 180 px de large. Fournir trois largeurs (180, 360, 540 px) et pas
  l'original : le script pose lui-même `sizes` à la largeur réelle de la vignette sur ses copies,
  le navigateur prend donc le 360 sur un écran 2x. Compter 15 à 40 ko par photo. Le `sizes="108px"`
  du balisage est celui de la bande de repli (60 % de la largeur).
- **Combien** : 5 à 8 photos. En dessous on voit la boucle, au-dessus on charge pour rien. Elles
  tournent dans l'ordre du balisage : alterner sujets et couleurs.
- **Cadrage** : toutes les vignettes ont le même ratio (`--bq-traine-ratio`, 4:5 par défaut), une
  photo en paysage est donc recadrée. `data-bq-point="70% 40%"` sur l'image garde le sujet.
- **Préchargement** : les copies ne sont créées que lorsque la zone approche de l'écran (ou au
  premier mouvement de souris), puis chargées et décodées (`decode()`) en tâche de fond. Une photo
  ne peut apparaître qu'une fois décodée ; tant qu'aucune ne l'est, la souris ne laisse rien. Une
  photo qui échoue est sautée. Dans la liste, garder `loading="lazy"` : une bande placée sous le
  premier écran est masquée avant d'avoir été demandée, et n'est donc jamais téléchargée sur
  ordinateur. Si la zone est dans le premier écran, le navigateur peut commencer à charger la
  bande avant que le script ne la masque : préférer alors le gabarit `<template>`.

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
| `data-bq-point` (sur une image) | `50% 50%` | point d'intérêt gardé dans la vignette |
| `--bq-photo-teinte` | `var(--c-surface-2)` | fond d'une vignette de la bande pendant son chargement ou après un échec |
| `<template data-bq-traine-images>` | liste visible | sources dans un gabarit : aucun repli affiché, rien de téléchargé sans souris |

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
une fois, quand la zone approche de l'écran ; la zone n'est mesurée qu'au moment d'une apparition,
pas à chaque mouvement. Les photos sont demandées à la taille de la vignette et décodées hors du
fil principal avant leur première apparition : pas de saccade au premier passage. Si les photos
sources changent, émettre `bq:photos` sur `document` : les copies suivent.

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
        {images.map((im) => (
          <li key={im.src}>
            <img src={im.src} srcSet={im.srcSet} sizes="108px" width={540} height={675} alt={im.alt} loading="lazy" decoding="async" />
          </li>
        ))}
      </ul>
    </section>
  );
}
```

Le script clone les images à l'initialisation : si la liste change, appeler `destroy()` puis
`init()` (mettre `images` dans les dépendances de l'effet).
