# Points chauds

## Ce que ça fait

Pose des points sur une vraie photo pour montrer ses détails : pastille d'accent avec un « + »,
onde qui se répète, étiquette pilule, valeur qui se déplie au survol, au focus clavier ou au clic.
Les positions sont données en % de l'image, et le script calcule leur place réelle à partir du
recadrage (`object-fit: cover` + `data-bq-point`) : un point reste sur son détail quand le cadre
change de ratio entre bureau et mobile.

## Quand s'en servir / quand l'éviter

- Oui : une planche et ses réglages, un véhicule et les zones traitées, une devanture, un plat ;
  avec une liste à côté qui reprend les mêmes détails (`data-bq-points-lien`).
- Non : plus de six ou sept points sur une photo (illisible sur mobile), une information
  essentielle qu'on ne trouverait que dans un point (elle doit aussi exister dans le texte ou la
  liste liée).

## Intégration

```html
<link rel="stylesheet" href="points-chauds.css">
<script src="points-chauds.js" defer></script>

<figure class="bq-points" data-bq-points data-bq-points-lien="#fiche" style="--bq-points-ratio: 4 / 5">
  <img class="bq-points__photo" src="planche-1280.jpg"
       srcset="planche-640.jpg 640w, planche-1280.jpg 1280w, planche-1920.jpg 1920w"
       sizes="(min-width: 821px) 55vw, 100vw"
       width="1200" height="1600" data-bq-point="50% 40%"
       alt="Planche debout contre le mur de l'atelier" loading="lazy" decoding="async">
  <button type="button" class="bq-points__point" data-bq-points-xy="50 15">
    <span class="bq-points__pastille" aria-hidden="true"></span>
    <span class="bq-points__etiquette">Nez <span class="bq-points__valeur">Rocker de 12 cm</span></span>
  </button>
  <!-- autres points… -->
  <figcaption class="bq-points__credit">Photo : Prénom Nom</figcaption>
</figure>

<!-- Liste liée (facultative) : même ordre que les points, ou data-bq-points-nom / data-bq-points-ligne -->
<ol class="bq-points-liste" id="fiche">
  <li><span class="bq-points-liste__index">01</span><span class="bq-points-liste__libelle">Le nez et son rocker</span>
      <svg class="bq-points-liste__fleche" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></li>
</ol>
```

Pour trouver `data-bq-points-xy` : ouvrir la photo d'origine, relever la position du détail en %
de sa largeur et de sa hauteur (pas du cadre recadré). Les deux nombres vont de 0 à 100.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-points-xy` (sur chaque point) | `50 50` | position du détail en % de l'image |
| `data-bq-point` (sur l'image ou la figure) | `50% 50%` | point de cadrage (object-position) ; les points suivent |
| `--bq-points-ratio` | `3 / 2` | ratio réservé du cadre (le changer par media query) |
| `--bq-points-rayon` | `0` | arrondi de la photo |
| `--bq-points-fond` | `0.72` | opacité du fond clair de l'étiquette |
| `--bq-points-valeur-max` | `2.8em` | hauteur max de la valeur dépliée (deux lignes) |
| `--bq-points-z` | `2` | empilement des points |
| `--bq-points-parallaxe-x` / `-y` | `-30px` / `-20px` | décalage au pointeur dans une scène (lit `--bq-sx`, `--bq-sy`) |
| `data-bq-points-lien` | aucun | sélecteur de la liste liée |
| `data-bq-points-nom` / `data-bq-points-ligne` | ordre | appariement point / ligne par nom |
| `data-bq-points-duree` | `900` | durée (ms) de l'apparition seule |
| `data-bq-points-decalage` | `0.5` | recouvrement des apparitions (0 : toutes ensemble, 1 : l'une après l'autre) |
| `data-bq-pilote="externe"` | seule | coupe l'apparition à l'écran ; `el.bqPilote.progres(p)` la pilote |

Évènement : `bq:points:actif` sur la figure, `detail { index, point, ligne, epingle }` (index -1
quand tout est fermé). Instance : `{ destroy, progres(p), placer(), ouvrir(i) }`.

## Variantes

- Étiquette à gauche et valeur vers le haut : automatiques près du bord droit et du bas
  (`bq-points__point--gauche`, `--haut`).
- `.bq-points-liste` : liste index / libellé / flèche, survol et ligne active en accent.
- Un point dont le détail sort du cadre recadré est masqué (`bq-points__point--hors`) et sauté au clavier.

## Accessibilité et mouvement réduit

Chaque point est un vrai `<button>` (nom = étiquette + valeur, `aria-expanded`). Tab parcourt les
points, les flèches passent au suivant ou au précédent, Début / Fin, Entrée ou Espace épingle,
Échap ferme. Un seul ouvert à la fois : survol, puis focus clavier, puis point épinglé au clic.
L'étiquette (texte #1f1b16 sur fond clair à 72 %) tient au moins 7:1 sur n'importe quelle photo.
Sans JS : la photo, puis les points en clair sous elle. En mouvement réduit : points visibles
d'emblée, pas d'onde, pas de transition.

## Performance

Le placement se calcule au chargement de l'image, au redimensionnement (ResizeObserver) et à
`bq:photos` : lectures d'abord, écritures ensuite, jamais dans une boucle. L'onde n'anime que
`transform` et `opacity`. L'apparition seule tourne une fois (rAF de 900 ms) puis s'arrête.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function PointsChauds({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const r = window.BQ.points.init(ref.current);
    return () => r.destroy();
  }, []);
  return <figure ref={ref} className="bq-points" data-bq-points>{children}</figure>;
}
```

Avec `next/image`, garder `width` / `height` réels (le script s'en sert avant le chargement) et
passer `className="bq-points__photo"`.
