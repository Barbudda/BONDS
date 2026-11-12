# Image dévoilée

## Ce que ça fait

Révèle une image par un masque `clip-path` (rideau qui s'écarte, iris qui s'ouvre, diagonale)
pendant que l'image, partie légèrement agrandie, revient à sa taille. Joué une fois à l'arrivée à
l'écran, ou lié à la progression du scroll.

## Quand s'en servir / quand l'éviter

- Oui : les deux ou trois images fortes d'une page (portrait, plat, lieu), pas toute une galerie.
- Non : sur l'image principale au-dessus de la ligne de flottaison (elle doit être là tout de
  suite, le LCP en dépend), sur une vignette de liste, sur une image porteuse d'un lien d'achat.
- Le masque rogne aussi les ombres et tout ce qui dépasse du cadre : poser l'attribut sur le cadre
  de l'image, pas sur la `figure` qui contient la légende.

## Intégration

```html
<link rel="stylesheet" href="image-devoilee.css">
<script src="image-devoilee.js" defer></script>

<div data-bq-devoile style="aspect-ratio: 4 / 5">
  <img class="bq-devoile__image" src="…" alt="…" width="800" height="1000">
</div>
```

Le cadre porte `data-bq-devoile` et fixe la taille (ratio ou hauteur). L'image intérieure porte
`.bq-devoile__image` et remplit le cadre.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-devoile` | `rideau` | `rideau`, `iris` ou `diagonale` |
| `data-bq-devoile-mode` | `entree` | `entree` (joué une fois) ou `lie` (suit le scroll, réversible) |
| `data-bq-devoile-debut` | `0.95` | mode lie : hauteur d'écran où le haut du cadre commence à s'ouvrir (0 = haut, 1 = bas) |
| `data-bq-devoile-fin` | `0.4` | mode lie : hauteur d'écran où l'image est entièrement dévoilée |
| `--bq-devoile-duree` | `var(--d-tres-lent)` = 900 ms | mode entree : durée du masque (le dézoom dure une fois et demie plus) |
| `--bq-devoile-zoom` | `0.16` | agrandissement de départ de l'image (`0` = pas de dézoom) |
| `--bq-devoile-rayon` | `72%` | iris : rayon final (à augmenter si l'origine est excentrée) |
| `--bq-devoile-origine` | `50% 50%` | iris : centre de l'ouverture |
| `BQ.devoile.init(el, { seuil, marge })` | `0.25`, `0px 0px -8% 0px` | mode entree : part visible et marge qui déclenchent |

## Variantes

- Portrait ou plat vu de dessus : `data-bq-devoile="iris"`.
- Grande image de transition entre deux sections : `data-bq-devoile="diagonale"
  data-bq-devoile-mode="lie"`.
- Iris qui part d'un détail : `--bq-devoile-origine: 30% 40%; --bq-devoile-rayon: 110%`.
- Sans dézoom (image déjà très cadrée) : `--bq-devoile-zoom: 0`.

## Accessibilité et mouvement réduit

Avec `prefers-reduced-motion: reduce`, l'image est affichée entière et immobile. Sans JS, aussi :
l'état masqué n'existe que sous la classe `bq-devoile--pret` posée par le script. Le texte
alternatif reste sur l'image, le masque ne change rien pour les lecteurs d'écran.

## Performance

N'anime que `clip-path` et `transform`. En mode `entree` : une transition CSS déclenchée par un
IntersectionObserver qui se débranche, aucune boucle. En mode `lie` : position mesurée au
chargement et à chaque changement de taille, boucle `requestAnimationFrame` uniquement quand le
cadre est à l'écran, une seule variable CSS écrite et seulement si elle change. Toujours donner
`width` et `height` à l'image pour éviter un saut de mise en page.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function ImageDevoilee({ src, alt, effet = "rideau" }) {
  const ref = useRef(null);
  useEffect(() => {
    const r = window.BQ.devoile.init(ref.current);
    return () => r.destroy();
  }, []);
  return (
    <div ref={ref} data-bq-devoile={effet} style={{ aspectRatio: "4 / 5" }}>
      <img className="bq-devoile__image" src={src} alt={alt} />
    </div>
  );
}
```

Charger `image-devoilee.js` une fois (`<Script strategy="afterInteractive">`) ou transformer l'IIFE
en module : remplacer `BQ.devoile = { init }` par `export { init }`.
