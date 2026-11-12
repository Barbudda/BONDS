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

<figure>
  <div data-bq-devoile data-bq-point="50% 62%" style="--bq-devoile-ratio: 4 / 5">
    <img class="bq-devoile__image"
         src="salle-960.jpg"
         srcset="salle-640.jpg 640w, salle-960.jpg 960w, salle-1600.jpg 1600w"
         sizes="(min-width: 900px) 45vw, 100vw"
         width="1600" height="2000" alt="La salle, tables dressées devant la baie vitrée"
         loading="lazy" decoding="async">
  </div>
  <figcaption>Photo : Prénom Nom</figcaption>
</figure>
```

Le cadre porte `data-bq-devoile` et réserve sa place par `--bq-devoile-ratio` (ou une hauteur).
Le média intérieur porte `.bq-devoile__image` et remplit le cadre en `object-fit: cover` : une
`<img>`, une `<video muted loop playsinline preload="metadata" poster="…">`, ou un `<picture>`
(la classe va alors sur le `<picture>`, le cadrage s'applique à l'image dedans).

### Avec vos photos

- **Cadrage** : `data-bq-point="50% 62%"` sur le cadre ou l'image garde le sujet dans le cadre
  quand le ratio recadre la photo (repli : centre). Le dézoom de départ rogne environ 8 % de chaque
  bord : ne pas coller le sujet au bord, ou baisser `--bq-devoile-zoom`.
- **Chargement** : en mode `entree`, le masque attend que la photo soit décodée (`decode()`), même
  si le cadre est déjà à l'écran. Si elle n'arrive pas en 6 s, ou si elle échoue, le masque s'ouvre
  sur la teinte d'attente (`--bq-photo-teinte`), jamais sur une icône cassée. En mode `lie`, le
  masque suit le scroll et la photo fond sur la teinte dès qu'elle est prête.
- **Poids conseillé** : la plus grande variante à 1600 px de large (150 à 250 ko en AVIF ou WebP),
  et `sizes` à la largeur réelle du cadre. Garder `loading="lazy"` : le navigateur charge la photo
  bien avant qu'elle n'atteigne l'écran.
- **Combien** : deux ou trois par page. Au-delà, l'effet se répète et se remarque.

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
| `--bq-devoile-ratio` | `auto` | ratio réservé du cadre (`4 / 5`, `16 / 9`, `1`) |
| `data-bq-point` (cadre ou image) | `50% 50%` | point d'intérêt de la photo, gardé dans le cadre |
| `--bq-photo-teinte` | `var(--c-surface-2)` | couleur du cadre pendant le chargement et en cas d'échec |
| `--bq-devoile-fondu` | `var(--d-moyen)` = 280 ms | mode lie : fondu de la photo arrivée après l'ouverture |
| `BQ.devoile.init(el, { seuil, marge })` | `0.25`, `0px 0px -8% 0px` | mode entree : part visible et marge qui déclenchent |
| `BQ.devoile.init(el, { attente })` | `6000` | mode entree : délai maximal (ms) avant d'ouvrir sur la teinte si la photo n'arrive pas ; `0` = attendre sans limite |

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
`width` et `height` à l'image et un ratio au cadre : aucun saut de mise en page. Les positions du
mode `lie` sont remesurées au chargement de la page et quand les photos changent (`bq:photos`).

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
    <div ref={ref} data-bq-devoile={effet} style={{ "--bq-devoile-ratio": "4 / 5" }}>
      <img className="bq-devoile__image" src={src} alt={alt} width={1600} height={2000} loading="lazy" decoding="async" />
    </div>
  );
}
```

Charger `image-devoilee.js` une fois (`<Script strategy="afterInteractive">`) ou transformer l'IIFE
en module : remplacer `BQ.devoile = { init }` par `export { init }`.
