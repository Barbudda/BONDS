# Scroll CSS natif

## Ce que ça fait

Quatre effets liés au scroll écrits uniquement en CSS (`animation-timeline: scroll()` et
`view()`) : une barre de progression de lecture, une image qui se déplie, un titre qui se resserre
et un fondu de section. Aucun JS : là où le navigateur ne suit pas, chaque élément garde son état
final.

## Quand s'en servir / quand l'éviter

- Oui : un article, une page « à propos », un site où l'on veut zéro script pour le mouvement.
- Oui : en complément de pièces JS, pour les effets qui n'ont pas besoin de logique.
- Non : si l'effet doit être identique partout. Firefox ne l'active pas encore par défaut : ses
  visiteurs voient la version statique, ce qui doit rester acceptable.
- Non : le fondu sur une section qui porte un formulaire ou un appel à l'action, on ne fait pas
  pâlir ce qui doit être utilisé.

## Intégration

```html
<link rel="stylesheet" href="scroll-css-natif.css">

<div class="bq-scroll-natif--lecture" aria-hidden="true"></div>

<figure>
  <img class="bq-scroll-natif--deplie"
       style="--bq-scroll-natif-ratio: 16 / 9; --bq-scroll-natif-point: 50% 60%" data-bq-point="50% 60%"
       src="table-six-1280.jpg"
       srcset="table-six-640.jpg 640w, table-six-1280.jpg 1280w, table-six-1920.jpg 1920w"
       sizes="(min-width: 800px) 760px, 100vw"
       width="1920" height="1280" alt="La table six dressée, deux assiettes et une carafe"
       loading="lazy" decoding="async">
  <figcaption>La table six. Photo : Prénom Nom</figcaption>
</figure>
<h2 class="bq-scroll-natif--resserre">Mardi, on goûte tout cru</h2>
<section class="bq-scroll-natif--fondu">…</section>
```

### Avec vos photos

- **La classe va sur l'`<img>`** (ou la `<video>`, ou un `<picture>` : l'image dedans est alors
  cadrée). Pas de cadre à ajouter, pas de script.
- **Place réservée** : `width` et `height` sur l'image suffisent. Pour imposer un autre ratio que
  celui du fichier, `--bq-scroll-natif-ratio: 16 / 9` : la photo est recadrée en cover.
- **Cadrage** : sans JS, `data-bq-point` n'est lu que là où `attr()` typé existe (Chrome et Edge
  133+). Pour tous les navigateurs, poser aussi `--bq-scroll-natif-point: 50% 60%` (les deux
  peuvent cohabiter, comme ci-dessus).
- **Chargement** : le fond de l'image porte `--bq-photo-teinte`. Si la photo n'est pas encore là
  quand elle entre à l'écran, le masque se déplie sur la teinte et la photo s'y pose ; avec
  `loading="lazy"` elle est en pratique demandée bien avant. Une photo qui échoue est recouverte
  par la teinte (Chrome, Edge, Firefox ; Safari garde son icône).
- **Poids conseillé** : largeur de la colonne en 2x (1280 à 1920 px, 120 à 250 ko en AVIF ou WebP).
- **Combien** : deux ou trois photos par article. Le rognage de départ cache 20 % de chaque côté :
  ne pas mettre le sujet au bord.

Chaque classe est indépendante : ne copier que les blocs utiles (la règle dans `@supports` et son
`@keyframes`). Le titre qui se resserre part légèrement plus grand que sa place : mettre
`overflow-x: clip` sur `body` ou sur son conteneur pour éviter un défilement horizontal.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-scroll-natif-lecture-epaisseur` | `3px` | hauteur de la barre de lecture |
| `--bq-scroll-natif-lecture-couleur` | `var(--c-accent)` | couleur de la barre |
| `--bq-scroll-natif-lecture-z` | `60` | empilement de la barre |
| `--bq-scroll-natif-deplie-haut` | `12%` | rognage vertical de départ de l'image |
| `--bq-scroll-natif-deplie-cote` | `20%` | rognage latéral de départ |
| `--bq-scroll-natif-deplie-rayon` | `var(--r-l)` | arrondi du masque |
| `--bq-scroll-natif-ratio` | `auto` (celui du fichier) | ratio imposé à la photo qui se déplie |
| `--bq-scroll-natif-point` | `50% 50%` | point d'intérêt de la photo (`data-bq-point` est lu aussi, là où `attr()` typé existe) |
| `--bq-photo-teinte` | `var(--c-surface-2)` | fond de la photo pendant le chargement et en cas d'échec |
| `--bq-scroll-natif-deplie-debut` / `-fin` | `entry 10%` / `cover 45%` | portion du passage à l'écran où l'image se déplie |
| `--bq-scroll-natif-resserre-echelle` | `1.12` | taille de départ du titre |
| `--bq-scroll-natif-resserre-opacite` | `0.3` | opacité de départ du titre |
| `--bq-scroll-natif-resserre-origine` | `0 100%` | point fixe du titre (`50% 100%` pour un titre centré) |
| `--bq-scroll-natif-resserre-debut` / `-fin` | `entry 0%` / `cover 40%` | portion du passage où le titre se pose |
| `--bq-scroll-natif-fondu-distance` | `40px` | glissement vertical du fondu |

## Variantes

- Barre liée à un seul article : `.bq-scroll-natif--article` sur l'article,
  `.bq-scroll-natif--portee` sur un ancêtre commun (souvent `body`), et
  `class="bq-scroll-natif--lecture bq-scroll-natif--lecture-article"` sur la barre. Elle se remplit
  entre le moment où l'article touche le haut de l'écran et celui où sa fin atteint le bas.
- Fondu en entrée seulement : supprimer les deux repères `exit` du `@keyframes`.
- Image qui s'ouvre en largeur seulement : `--bq-scroll-natif-deplie-haut: 0%`.

## Accessibilité et mouvement réduit

Tout le mouvement est dans `@media (prefers-reduced-motion: no-preference)` : avec le mouvement
réduit, la barre de lecture n'existe pas et les trois autres effets sont à l'état final. La barre
est décorative, lui laisser `aria-hidden="true"`. Aucun contenu n'est caché par défaut : sans
prise en charge, le CSS ne s'applique simplement pas.

## Performance

Animations pilotées par le scroll, sans JS. `transform` et `opacity` tournent sur le compositeur,
`clip-path` ne provoque qu'un repaint. Le titre se resserre par `transform: scale` et non par
`letter-spacing`, qui relancerait la mise en page à chaque image.

Prise en charge : Chrome et Edge 115+, Safari 26+. La barre liée à un article demande
`timeline-scope` (Chrome et Edge 116+, Safari 26+).

## Avec React / Next.js

Rien à initialiser : importer `scroll-css-natif.css` dans le layout (ou copier les règles dans le
CSS global) et poser les classes.

```jsx
import "./scroll-css-natif.css";

export function Titre({ children }) {
  return <h2 className="bq-scroll-natif--resserre">{children}</h2>;
}
```
