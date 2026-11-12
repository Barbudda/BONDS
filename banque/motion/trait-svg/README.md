# Trait SVG

## Ce que ça fait

Dessine un tracé SVG à mesure que la page défile (le trait suit la progression du scroll et se
rembobine si l'on remonte), ou une seule fois quand il arrive à l'écran. Prévu pour une
signature, une flèche dessinée à la main, une carte de parcours.

## Quand s'en servir / quand l'éviter

- Oui : un seul dessin au trait par écran, qui raconte quelque chose (un trajet, un geste, un lien
  entre deux blocs).
- Non : un pictogramme d'interface, un logo que l'on doit reconnaître tout de suite, un dessin
  rempli (seul le contour s'anime).
- Non : un trait déjà en pointillé. L'effet utilise `stroke-dasharray`, les deux ne se cumulent
  pas.

## Intégration

```html
<link rel="stylesheet" href="trait-svg.css">
<script src="trait-svg.js" defer></script>

<svg data-bq-trait viewBox="0 0 440 900" role="img" aria-label="Le trajet du stage">
  <path d="M196 70 C250 120 …" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
  <circle data-bq-trait-fixe cx="196" cy="70" r="7"/>
</svg>
```

Poser `data-bq-trait` sur le `<svg>` : tous ses tracés (`path`, `line`, `polyline`, `polygon`,
`circle`, `ellipse`, `rect`) sont pris, sauf ceux qui portent `data-bq-trait-fixe`. On peut aussi
le poser sur un tracé seul. Les tracés doivent avoir un `stroke` et `fill="none"`.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-trait` | `scroll` | `scroll` (lié à la progression) ou `entree` (joué une fois) |
| `data-bq-trait-ordre` | `ensemble` | `suite` : les tracés se dessinent l'un après l'autre, dans l'ordre du SVG |
| `data-bq-trait-debut` | `0.85` | mode scroll : le dessin commence quand son haut passe cette hauteur d'écran (0 = haut, 1 = bas) |
| `data-bq-trait-fin` | `0.5` | mode scroll : le dessin est fini quand son bas atteint cette hauteur d'écran |
| `data-bq-trait-fixe` | absent | sur un tracé : il ne s'anime pas |
| `--bq-trait-duree` | `1400ms` | mode entree : durée du tracé |
| `--bq-trait-decalage` | `220ms` | mode entree : écart entre deux tracés |
| `BQ.trait.init(el, { debut, fin })` | `0.85`, `0.5` | mêmes repères pour tous les dessins |

## Variantes

- Carte de parcours haute : mode scroll, texte en `position: sticky` à côté (voir la démo).
- Signature : `data-bq-trait="entree"`, un seul `path` continu, `--bq-trait-duree: 1800ms`.
- Flèche à main levée : `data-bq-trait="entree"` avec deux tracés (le fût puis la pointe).
- Dessin en bas de page, qui ne peut pas remonter jusqu'au milieu de l'écran : monter
  `data-bq-trait-fin` à `0.9`, ou passer en mode `entree`.

## Accessibilité et mouvement réduit

Avec `prefers-reduced-motion: reduce`, le dessin est affiché complet d'emblée. Sans JS, aussi :
les règles CSS ne visent que la classe posée par le script. Donner au SVG `role="img"` et un
`aria-label` qui dit ce qu'il montre, ou `aria-hidden="true"` s'il est purement décoratif.

## Performance

Seul `stroke-dashoffset` change (repaint du tracé, pas de mise en page), grâce à
`pathLength="1"` : aucune mesure de longueur. Position du dessin mesurée au chargement et à chaque
changement de taille, jamais dans la boucle. La boucle `requestAnimationFrame` ne tourne que si un
dessin lié au scroll est à l'écran et n'écrit que si la valeur change. Le mode `entree` n'a pas
de boucle : une transition CSS. Avec `vector-effect: non-scaling-stroke`, `pathLength` est mal
géré par certains navigateurs : l'éviter sur ces tracés.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Parcours() {
  const ref = useRef(null);
  useEffect(() => {
    const r = window.BQ.trait.init(ref.current);
    return () => r.destroy();
  }, []);
  return (
    <svg ref={ref} data-bq-trait viewBox="0 0 440 900" role="img" aria-label="Le trajet du stage">
      <path d="…" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
```

Charger `trait-svg.js` une fois (`<Script strategy="afterInteractive">`) ou transformer l'IIFE en
module : remplacer `BQ.trait = { init }` par `export { init }`.
