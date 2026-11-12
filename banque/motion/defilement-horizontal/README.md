# Défilement horizontal

## Ce que ça fait

Épingle une section à l'écran et fait avancer son contenu de droite à gauche pendant que le
visiteur scrolle verticalement ; la hauteur de la section est calculée d'après la largeur à
parcourir. Sur mobile, sans JS ou avec le mouvement réduit, la même rangée se fait défiler au
doigt avec `scroll-snap`.

## Quand s'en servir / quand l'éviter

- Oui : une suite ordonnée de quatre à huit éléments (étapes d'une prestation, frise, sélection de
  réalisations). Une seule fois par page.
- Non : pour une liste que l'on doit pouvoir parcourir vite ou comparer (tarifs, catalogue).
- Non : si un ancêtre de la section a `overflow: hidden` ou `auto`, `position: sticky` ne
  fonctionnera pas. Utiliser `overflow: clip` sur l'ancêtre.

## Intégration

```html
<link rel="stylesheet" href="defilement-horizontal.css">
<script src="defilement-horizontal.js" defer></script>

<section class="bq-horizontal" data-bq-horizontal aria-labelledby="titre-etapes">
  <div class="bq-horizontal__cadre">
    <div class="bq-horizontal__entete"><h2 id="titre-etapes">…</h2></div>
    <ol class="bq-horizontal__piste">
      <li>
        <figure class="bq-horizontal__carte">
          <div class="bq-horizontal__photo" data-bq-point="40% 60%">
            <img src="prelavage-640.jpg"
                 srcset="prelavage-480.jpg 480w, prelavage-640.jpg 640w, prelavage-1040.jpg 1040w"
                 sizes="(min-width: 700px) 520px, 78vw"
                 width="1040" height="780" alt="Voiture couverte de mousse dans la baie de lavage"
                 loading="lazy" decoding="async">
          </div>
          <figcaption class="bq-horizontal__legende">
            <h3>Prélavage</h3>
            <p>Mousse active, temps de pose, rinçage à basse pression.</p>
            <small class="bq-horizontal__credit">Photo : Prénom Nom</small>
          </figcaption>
        </figure>
      </li>
      <li>…</li><li>…</li>
    </ol>
    <div class="bq-horizontal__jauge" aria-hidden="true"><span></span></div>
  </div>
</section>
```

`__entete` et `__jauge` sont facultatifs. Les enfants directs de `__piste` sont les panneaux : la
carte photo ci-dessus (`__carte`, `__photo`, `__legende`, `__credit`) est fournie, mais un panneau
peut contenir n'importe quoi.
Ne pas mettre de `padding` vertical ni de bordure sur `.bq-horizontal` : sa hauteur est calculée,
l'espace se règle sur les sections voisines ou dans `__cadre`.

### Avec vos photos

- **Ratio réservé** : chaque cadre `__photo` prend `--bq-horizontal-photo-ratio` (4:3 par défaut),
  quelles que soient les photos. Des photos en portrait et en paysage peuvent donc se suivre : elles
  sont recadrées, la rangée reste alignée et sa largeur ne change pas au chargement. (Le nom
  `--bq-horizontal-ratio` était déjà pris par la vitesse de défilement.)
- **Cadrage** : `data-bq-point="40% 60%"` sur le cadre ou l'image garde le sujet visible.
- **Hauteur d'écran** : en mode épinglé, tout le panneau doit tenir dans l'écran. La photo est
  plafonnée à `--bq-horizontal-photo-haut` (46vh) ; garder des légendes de deux ou trois lignes.
- **Poids conseillé** : un panneau fait 520 px au plus, donc 1040 px suffit pour un écran 2x
  (60 à 110 ko en AVIF ou WebP). `sizes="(min-width: 700px) 520px, 78vw"`.
- **Préchargement** : garder `loading="lazy"`. Quand la section épinglée arrive à l'écran, le script
  demande toutes les photos de la piste d'un coup : elles sont là avant de glisser dans le champ.
  En attendant, le cadre montre `--bq-photo-teinte`, puis la photo arrive en fondu court.
- **Combien** : quatre à huit panneaux. Au-delà, le scroll épinglé devient long.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-horizontal-min` | `800` | largeur de fenêtre (px) à partir de laquelle la section s'épingle |
| `--bq-horizontal-largeur` | `min(78vw, 520px)` | largeur d'un panneau |
| `--bq-horizontal-ecart` | `var(--e-5)` = 24 px | espace entre deux panneaux |
| `--bq-horizontal-marge` | `var(--gouttiere)` | retrait à gauche et à droite de la rangée |
| `--bq-horizontal-ratio` | `1` | scroll vertical nécessaire par pixel horizontal (`1.5` = plus lent) |
| `--bq-horizontal-haut` | `0px` | hauteur d'un en-tête fixe à laisser libre au-dessus du cadre |
| `--bq-horizontal-photo-ratio` | `4 / 3` | ratio réservé du cadre `__photo` |
| `--bq-horizontal-photo-haut` | `46vh` | hauteur maximale de la photo en mode épinglé |
| `--bq-horizontal-rayon` | `var(--r-l)` | arrondi du cadre photo |
| `data-bq-point` (cadre `__photo` ou image) | `50% 50%` | point d'intérêt de la photo |
| `--bq-photo-teinte` | `var(--c-surface-2)` | couleur du cadre pendant le chargement et en cas d'échec |
| `BQ.horizontal.init(el, { min })` | `800` | même seuil que l'attribut, pour toutes les sections |

## Variantes

- Sans titre ni jauge : ne garder que `__cadre` et `__piste`.
- Panneaux pleine largeur : `--bq-horizontal-largeur: 100vw; --bq-horizontal-ecart: 0px; --bq-horizontal-marge: 0px`.
- Toujours en scroll natif (pas d'épinglage) : `data-bq-horizontal-min="99999"`, ou ne pas charger
  le script.

## Accessibilité et mouvement réduit

Avec `prefers-reduced-motion: reduce`, la section n'est pas épinglée : elle garde le scroll
horizontal natif, utilisable au doigt, au pavé tactile et au clavier. Sans JS, même chose. En mode
épinglé, quand un lien d'un panneau hors champ reçoit le focus au clavier, la page se place à la
hauteur qui l'amène au centre. Garder une vraie liste (`ol` ou `ul`) pour que le nombre d'éléments
soit annoncé.

## Performance

N'anime que `transform`. Largeur à parcourir, position et hauteur de la section sont mesurées au
chargement, au chargement de chaque photo, sur `bq:photos`, puis à chaque changement de taille
(ResizeObserver sur `body`), jamais dans la boucle.
La boucle `requestAnimationFrame` ne tourne que lorsque la section est à l'écran et n'écrit que si
la valeur change. Le cadre épinglé utilise `100vh` : sur mobile en mode épinglé, préférer un seuil
`min` qui l'exclut.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Horizontal({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const r = window.BQ.horizontal.init(ref.current);
    return () => r.destroy();
  }, []);
  return (
    <section ref={ref} className="bq-horizontal" data-bq-horizontal>
      <div className="bq-horizontal__cadre">
        <ul className="bq-horizontal__piste">{children}</ul>
      </div>
    </section>
  );
}
```

Charger `defilement-horizontal.js` une fois (`<Script strategy="afterInteractive">`) ou transformer
l'IIFE en module : remplacer `BQ.horizontal = { init }` par `export { init }`.
