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
      <li>…</li><li>…</li><li>…</li>
    </ol>
    <div class="bq-horizontal__jauge" aria-hidden="true"><span></span></div>
  </div>
</section>
```

`__entete` et `__jauge` sont facultatifs. Les enfants directs de `__piste` sont les panneaux.
Ne pas mettre de `padding` vertical ni de bordure sur `.bq-horizontal` : sa hauteur est calculée,
l'espace se règle sur les sections voisines ou dans `__cadre`.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-horizontal-min` | `800` | largeur de fenêtre (px) à partir de laquelle la section s'épingle |
| `--bq-horizontal-largeur` | `min(78vw, 520px)` | largeur d'un panneau |
| `--bq-horizontal-ecart` | `var(--e-5)` = 24 px | espace entre deux panneaux |
| `--bq-horizontal-marge` | `var(--gouttiere)` | retrait à gauche et à droite de la rangée |
| `--bq-horizontal-ratio` | `1` | scroll vertical nécessaire par pixel horizontal (`1.5` = plus lent) |
| `--bq-horizontal-haut` | `0px` | hauteur d'un en-tête fixe à laisser libre au-dessus du cadre |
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
chargement puis à chaque changement de taille (ResizeObserver sur `body`), jamais dans la boucle.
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
