# Parallaxe

## Ce que ça fait

Décale légèrement un élément par rapport au défilement : `data-bq-parallaxe="0.2"` retient 20 %
du scroll (l'élément paraît plus loin), une valeur négative le fait devancer la page. Quand le
navigateur gère `animation-timeline: view()`, tout passe par le CSS ; sinon une boucle
`requestAnimationFrame` prend le relais, uniquement pendant que l'élément est à l'écran.

## Quand s'en servir / quand l'éviter

- Oui : une image dans sa fenêtre, un objet décoratif, deux ou trois éléments à des vitesses
  différentes pour donner de la profondeur.
- Non : sur du texte courant, sur un bouton ou un formulaire, sur plus d'une poignée d'éléments
  par écran. Au-delà de `0.3` l'effet se voit trop et les éléments se chevauchent.
- Jamais sur un élément `position: sticky` ou `fixed`.

## Intégration

```html
<link rel="stylesheet" href="parallaxe.css">
<script src="parallaxe.js" defer></script>

<!-- Une photo qui glisse dans son cadre -->
<div class="bq-parallaxe__cadre" style="--bq-parallaxe-ratio: 4 / 5">
  <img data-bq-parallaxe="0.12" data-bq-point="50% 55%"
       src="dune-960.jpg"
       srcset="dune-640.jpg 640w, dune-960.jpg 960w, dune-1600.jpg 1600w"
       sizes="(min-width: 900px) 45vw, 100vw"
       width="1600" height="2000" alt="La dune vue depuis la porte de l'atelier"
       loading="lazy" decoding="async">
</div>

<!-- Un élément libre (figure, objet décoratif) -->
<figure data-bq-parallaxe="-0.06">
  <img src="fish-640.jpg" width="640" height="800" alt="Fish posé contre le mur" loading="lazy" decoding="async">
  <figcaption>Fish, queue en hirondelle</figcaption>
</figure>
```

Dans `.bq-parallaxe__cadre`, l'attribut va sur l'`<img>` (ou la `<video>`), y compris à
l'intérieur d'un `<picture>`. Le cadre réserve son ratio et porte la teinte d'attente.

### Avec vos photos

- **Débord calculé** : la photo dépasse du cadre de `|vitesse| x (demi-écran + demi-cadre)` en
  haut et en bas, soit exactement le décalage maximal possible tant que le cadre est visible. Aucun
  bord ne peut apparaître, quelle que soit la vitesse ou la taille de l'écran, et la photo n'est pas
  agrandie plus que nécessaire. Ordre de grandeur : à `0.12` sur un écran de 800 px, un cadre de
  500 px de haut montre environ 76 % de la hauteur de la photo.
- **Cadrage** : la photo est donc toujours un peu rognée en hauteur. Fournir une image plus haute
  que le cadre (un 4:5 pour un cadre 1:1, un 3:2 pour un bandeau 2:1) et poser
  `data-bq-point="50% 55%"` sur le sujet.
- **Poids conseillé** : la variante la plus large à 1600 px, `sizes` à la largeur du cadre.
  Compter la hauteur du débord dans le choix de la résolution.
- **Chargement** : le cadre montre `--bq-photo-teinte` puis la photo arrive en fondu court ; une
  photo qui échoue laisse la teinte (y compris dans un bloc libre, où l'image en échec est
  cachée). `loading="lazy"` convient hors du premier écran.
- **Combien** : deux ou trois cadres par page, pas plus d'un à l'écran à la fois.

Le décalage vaut `-vitesse x (distance entre le centre de l'élément et le centre de l'écran)` :
il est nul quand l'élément est au milieu de l'écran, donc la mise en page d'origine reste juste.
Le déplacement utilise la propriété `translate` : un `transform` déjà posé sur l'élément est
conservé.

Sans JS du tout : `class="bq-parallaxe" style="--bq-parallaxe-vitesse: 0.2"` marche dans les
navigateurs qui gèrent les animations liées au scroll, et reste immobile ailleurs.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-parallaxe` | `0.2` | vitesse : positif = retient le scroll, négatif = devance |
| `--bq-parallaxe-vitesse` | `0.2` | même réglage en CSS (lu si l'attribut est vide) |
| `--bq-parallaxe-force` | `1` | multiplicateur ; `0` dans une media query coupe l'effet sur mobile |
| `--bq-parallaxe-ratio` | `3 / 2` | ratio réservé de `.bq-parallaxe__cadre` |
| `data-bq-point` (image ou cadre) | `50% 50%` | point d'intérêt de la photo, gardé dans le cadre |
| `--bq-photo-teinte` | `var(--c-surface-2)` | couleur du cadre pendant le chargement et en cas d'échec |
| `--bq-parallaxe-marge` | calculé | force le débord de la photo en haut et en bas du cadre (par défaut il est déduit de la vitesse) |
| `--bq-parallaxe-fondu` | `var(--d-moyen)` = 280 ms | fondu de la photo à son chargement |
| `BQ.parallaxe.init(el, { natif: false })` | `true` | force la boucle JS (pour tester le repli) |

## Variantes

- Photo dans un cadre : `.bq-parallaxe__cadre` + vitesse de `0.08` à `0.2`. Le débord suit tout
  seul ; plus la vitesse monte, plus la photo est rognée.
- Objets flottants : vitesses de signes opposés sur deux voisins (`0.1` et `-0.06`).
- Coupé sur mobile : `@media (max-width: 640px) { .ma-section { --bq-parallaxe-force: 0; } }`.

## Accessibilité et mouvement réduit

Avec `prefers-reduced-motion: reduce`, rien ne bouge : ni animation CSS, ni boucle JS. Sans JS,
les éléments restent à leur place. Le contenu n'est jamais masqué par l'effet. Dans ces deux cas
la photo remplit exactement son cadre, sans débord. Le point d'intérêt et l'échec propre restent
actifs en mouvement réduit.

## Performance

Chemin natif : animation `translate` pilotée par le scroll, sur le compositeur, zéro JS par image.
Chemin de repli : positions mesurées une fois puis à chaque changement de taille (ResizeObserver
sur `body`), aucune lecture de mise en page dans la boucle, écriture seulement si la valeur
change, boucle arrêtée quand aucun élément n'est visible ou que l'onglet est caché. Les positions
sont remesurées au chargement de chaque photo et sur `bq:photos`. Le cadre utilise
`overflow: clip` : avec `hidden`, il deviendrait le conteneur de la timeline `view()` et l'effet
natif ne bougerait plus.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Parallaxe({ vitesse = 0.12, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const r = window.BQ.parallaxe.init(ref.current);
    return () => r.destroy();
  }, [vitesse]);
  return <div ref={ref} data-bq-parallaxe={vitesse}>{children}</div>;
}
```

Charger `parallaxe.js` une fois (`<Script strategy="afterInteractive">`) ou transformer l'IIFE en
module : remplacer `BQ.parallaxe = { init }` par `export { init }`.
