# Cartes empilées

## Ce que ça fait

Des cartes qui viennent se poser les unes sur les autres pendant le scroll : chacune s'arrête un
cran plus bas que la précédente, et celles du dessous rétrécissent légèrement. L'empilement est en
CSS (`position: sticky`), le script n'ajoute que la réduction.

## Quand s'en servir / quand l'éviter

- Oui : trois à six blocs de même nature et de hauteur proche (offres, étapes, prestations).
- Non : des cartes de hauteurs très différentes (elles se décollent à des moments différents en
  fin de pile), des cartes plus hautes que l'écran (le script repasse alors en liste simple).
- Non : dans un conteneur en `display: grid` ou sous un ancêtre en `overflow: hidden` : `sticky`
  ne fonctionnerait pas.

## Intégration

```html
<link rel="stylesheet" href="cartes-empilees.css">
<script src="cartes-empilees.js" defer></script>

<ol class="bq-empile" data-bq-empile>
  <li class="bq-empile__carte">…</li>
  <li class="bq-empile__carte">…</li>
  <li class="bq-empile__carte">…</li>
</ol>
```

Chaque carte doit avoir un fond opaque (elle recouvre la précédente). Donner aux cartes une
hauteur minimale commune (`min-height: 60vh` par exemple) rend la pile régulière.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-empile-haut` | `72px` | distance entre le haut de l'écran et la première carte collée |
| `--bq-empile-cran` | `16px` | décalage vertical entre deux cartes empilées (la tranche visible) |
| `--bq-empile-ecart` | `var(--e-6)` = 40 px | espace entre deux cartes avant empilement |
| `--bq-empile-fin` | `0px` | marge sous la dernière carte, pendant laquelle la pile reste collée |
| `data-bq-empile-reduction` | `0.05` | réduction par carte posée dessus (`0` = aucune) |
| `BQ.empile.init(el, { reduction })` | `0.05` | même réglage pour toutes les piles |

## Variantes

- Pile serrée, façon dossier : `--bq-empile-cran: 8px` et `data-bq-empile-reduction="0.03"`.
- Sans réduction, sans JS : ne pas charger le script, l'empilement reste.
- Avec un en-tête fixe : régler `--bq-empile-haut` sur sa hauteur plus une marge.

## Accessibilité et mouvement réduit

Avec `prefers-reduced-motion: reduce`, les cartes redeviennent une liste ordinaire, sans
collage ni réduction. L'ordre du DOM est l'ordre de lecture, rien n'est masqué aux lecteurs
d'écran. Si une carte dépasse la hauteur de l'écran, la pile est désactivée (classe
`bq-empile--plat`) pour que son contenu reste entièrement lisible.

## Performance

N'anime que `transform`. Les positions naturelles des cartes sont mesurées au chargement et à
chaque changement de taille (ResizeObserver sur `body`), jamais dans la boucle. La boucle
`requestAnimationFrame` ne tourne que lorsque la pile est à l'écran et n'écrit que si l'échelle
d'une carte change.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Pile({ cartes }) {
  const ref = useRef(null);
  useEffect(() => {
    const r = window.BQ.empile.init(ref.current);
    return () => r.destroy();
  }, [cartes.length]);
  return (
    <ol ref={ref} className="bq-empile" data-bq-empile>
      {cartes.map((c) => <li key={c.id} className="bq-empile__carte">{c.contenu}</li>)}
    </ol>
  );
}
```

Charger `cartes-empilees.js` une fois (`<Script strategy="afterInteractive">`) ou transformer
l'IIFE en module : remplacer `BQ.empile = { init }` par `export { init }`.
