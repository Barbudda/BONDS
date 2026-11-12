# Hero éditorial

## Ce que ça fait

Pose un titre très grand à gauche sur une grille de douze colonnes, un chapeau, un seul bouton, et
une vraie photo qui colle au bord droit de l'écran et dépasse sous la section. Un petit script
facultatif s'occupe du point d'intérêt, du fondu au chargement et d'une photo absente.

## Quand s'en servir / quand l'éviter

- Oui : page d'accueil d'un artisan ou d'un lieu qui a une bonne photo verticale et une promesse
  courte (un atelier, une table, un chantier naval).
- Non : sans image de qualité (prendre `hero-typographique`), avec un titre de plus de huit ou
  neuf mots (il s'étale sur cinq lignes), ou quand il faut deux actions concurrentes.

## Intégration

```html
<link rel="stylesheet" href="hero-editorial.css">
<script src="hero-editorial.js" defer></script>

<section class="bq-hero-edito">
  <p class="bq-hero-edito__repere">Atelier Rabot, shape à la main à Guéthary</p>
  <h1 class="bq-hero-edito__titre">Une planche taillée pour <em>vos</em> vagues</h1>
  <div class="bq-hero-edito__suite">
    <p class="bq-hero-edito__chapeau">Deux ou trois phrases concrètes.</p>
    <a class="bq-hero-edito__bouton" href="/commande">Commander un shape</a>
  </div>
  <figure class="bq-hero-edito__media">
    <div class="bq-hero-edito__cadre">
      <img class="bq-hero-edito__image" src="atelier-960.jpg"
           srcset="atelier-640.jpg 640w, atelier-960.jpg 960w, atelier-1440.jpg 1440w"
           sizes="(min-width: 900px) 34vw, 100vw"
           width="1440" height="1920" alt="Trois pains bruts contre le mur de l'atelier"
           data-bq-point="50% 40%" fetchpriority="high" decoding="async">
    </div>
    <figcaption class="bq-hero-edito__legende">Pains bruts avant stratification. Photo : Prénom Nom</figcaption>
  </figure>
</section>
```

La section suivante doit prévoir un `padding-top` au moins égal au débord (64 px par défaut) :
l'image la recouvre. Le `__cadre` est conseillé (l'ancien balisage, image seule dans le `figure`,
marche toujours mais sans fondu ni teinte en cas d'échec). Le `__repere` est facultatif ; s'il reste, il informe (un lieu précis, un
statut), il ne décore pas.

### Avec vos photos

- **Format.** Sur grand écran le cadre est étroit et haut (un quart de la largeur, au moins
  `--bq-hero-edito-hauteur`) : une photo verticale y tient presque entière, une photo horizontale
  n'y montre que sa bande centrale. En mobile le cadre passe en `4 / 3` : c'est alors la photo
  verticale qui est coupée en haut et en bas.
- **Point d'intérêt.** `data-bq-point="50% 40%"` sur l'image garde le sujet à l'écran dans les
  deux recadrages. Sans script : `style="--bq-hero-edito-point: 50% 40%"` sur le `figure`.
- **Photo claire ou sombre.** Aucun texte n'est posé sur la photo, donc aucun voile : elle reste
  telle que le client l'a envoyée. Une photo très claire se fond dans `--c-fond` : la légende
  au-dessus marque alors le bord.
- **Crédit.** Dans le `figcaption`, à la suite de la légende.
- Le script est facultatif : sans lui la photo s'affiche, cadrée au centre, dans son format réservé. Avec lui, `data-bq-point` est lu, la photo entre en fondu une fois chargée, et un fichier manquant laisse la teinte d'attente au lieu d'une icône cassée.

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
| `--bq-hero-edito-ratio` | aucun | même réglage que `-ratio-mobile`, prioritaire s'il est posé |
| `data-bq-point` (sur l'image) ou `--bq-hero-edito-point` | `50% 50%` | point d'intérêt gardé au recadrage |
| `--bq-hero-edito-teinte` | `var(--c-surface-2)` | couleur du cadre avant l'arrivée de la photo, et si elle manque |
| `--bq-hero-edito-fondu` | `var(--d-lent)` | durée du fondu d'arrivée de la photo |
| `--bq-hero-edito-haut` | `var(--e-7)` | espace au-dessus du contenu |
| `--bq-hero-edito-rayon` | `0` | rayon de l'image |

## Variantes

- `bq-hero-edito--media-gauche` : image collée au bord gauche, texte à droite.
- `bq-hero-edito--sans-debord` : l'image s'arrête au bas de la section.
- Image plus large : `--bq-hero-edito-media-debut: 8` avec `--bq-hero-edito-colonnes-titre: 5`.

## Accessibilité et mouvement réduit

Un seul `h1`, texte jamais posé sur l'image (aucun risque de contraste), bouton de 48 px de haut
avec focus visible. L'`alt` décrit ce que la photo montre pour ce site. Deux transitions : le fond
du bouton et le fondu d'arrivée de la photo ; les deux sont coupées avec
`prefers-reduced-motion: reduce`.

## Performance

Donner `width`, `height`, `srcset`, `sizes` et `fetchpriority="high"` à l'image : c'est l'élément
LCP, pas de `loading="lazy"` ici. Le script (2,4 ko) ne pose que deux écouteurs par photo.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function HeroEdito({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const p = window.BQ.heroEdito.init(ref.current);
    return () => p.destroy();
  }, []);
  return <section ref={ref} className="bq-hero-edito">{children}</section>;
}
```

Le script ne sert qu'aux photos (point d'intérêt, fondu, échec) ; sans photo, copier le balisage en
JSX et importer le CSS suffit. Avec `next/image`, garder le cadre et passer `fill` et `sizes` à
l'image : le cadre réserve le format.

Avec `next/image`, passer `className="bq-hero-edito__image"` et `priority`.
