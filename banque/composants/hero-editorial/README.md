# Hero éditorial

## Ce que ça fait

Pose un titre très grand à gauche sur une grille de douze colonnes, un chapeau, un seul bouton, et
une image qui colle au bord droit de l'écran et dépasse sous la section. CSS seul.

## Quand s'en servir / quand l'éviter

- Oui : page d'accueil d'un artisan ou d'un lieu qui a une bonne photo verticale et une promesse
  courte (un atelier, une table, un chantier naval).
- Non : sans image de qualité (prendre `hero-typographique`), avec un titre de plus de huit ou
  neuf mots (il s'étale sur cinq lignes), ou quand il faut deux actions concurrentes.

## Intégration

```html
<link rel="stylesheet" href="hero-editorial.css">

<section class="bq-hero-edito">
  <p class="bq-hero-edito__repere">Atelier Rabot, shape à la main à Guéthary</p>
  <h1 class="bq-hero-edito__titre">Une planche taillée pour <em>vos</em> vagues</h1>
  <div class="bq-hero-edito__suite">
    <p class="bq-hero-edito__chapeau">Deux ou trois phrases concrètes.</p>
    <a class="bq-hero-edito__bouton" href="/commande">Commander un shape</a>
  </div>
  <figure class="bq-hero-edito__media">
    <img class="bq-hero-edito__image" src="atelier.avif" alt="Trois pains bruts contre le mur de l'atelier"
         width="800" height="1120" fetchpriority="high">
    <figcaption class="bq-hero-edito__legende">Photo : nom de l'auteur</figcaption>
  </figure>
</section>
```

La section suivante doit prévoir un `padding-top` au moins égal au débord (64 px par défaut) :
l'image la recouvre. Le `__repere` est facultatif ; s'il reste, il informe (un lieu précis, un
statut), il ne décore pas.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-hero-edito-debord` | `var(--e-7)` = 64 px | hauteur dont l'image dépasse sous la section |
| `--bq-hero-edito-taille` | `var(--t-hero)` | corps du titre |
| `--bq-hero-edito-graisse` | `400` | graisse du titre |
| `--bq-hero-edito-colonnes-titre` | `7` | nombre de colonnes occupées par le titre (sur 12) |
| `--bq-hero-edito-media-debut` | `10` | ligne de grille où commence l'image (2 à 14) |
| `--bq-hero-edito-hauteur` | `min(78svh, 720px)` | hauteur minimale de l'image sur grand écran |
| `--bq-hero-edito-ratio-mobile` | `4 / 3` | format de l'image sous 900 px |
| `--bq-hero-edito-haut` | `var(--e-7)` | espace au-dessus du contenu |
| `--bq-hero-edito-rayon` | `0` | rayon de l'image |

## Variantes

- `bq-hero-edito--media-gauche` : image collée au bord gauche, texte à droite.
- `bq-hero-edito--sans-debord` : l'image s'arrête au bas de la section.
- Image plus large : `--bq-hero-edito-media-debut: 8` avec `--bq-hero-edito-colonnes-titre: 5`.

## Accessibilité et mouvement réduit

Un seul `h1`, texte jamais posé sur l'image (aucun risque de contraste), bouton de 48 px de haut
avec focus visible. La seule transition est le changement de fond du bouton ; elle est coupée avec
`prefers-reduced-motion: reduce`.

## Performance

Aucun JS. Donner `width`, `height` et `fetchpriority="high"` à l'image : c'est l'élément LCP. Pas
d'animation d'entrée, le hero est là tout de suite.

## Avec React / Next.js

Pas de script : copier le balisage en JSX (`class` devient `className`) et importer le CSS. Avec
`next/image`, passer `className="bq-hero-edito__image"` et `priority`.
