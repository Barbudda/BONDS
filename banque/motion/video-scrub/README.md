# Vidéo pilotée par le scroll

## Ce que ça fait

Une vidéo avance et recule avec la progression du scroll. Comme une vidéo à peu d'images clés ne se
cale pas en direct sans saccade, la pièce la lit une fois, garde chaque image en mémoire (JPEG) et
dessine dans un canvas l'image demandée.

## Quand s'en servir / quand l'éviter

- Oui : un travelling court (3 à 10 s) en ouverture, un objet qui tourne, une approche de drone.
- Non : une vidéo longue (le cache est plafonné à 360 images, soit 15 s à 24 images par seconde) ;
  une vidéo qui doit avoir du son ou des contrôles ; un fichier lourd sur mobile sans version
  allégée.

## Intégration

```html
<link rel="stylesheet" href="video-scrub.css">
<script src="video-scrub.js" defer></script>

<section class="bq-video-scrub" data-bq-video-scrub>
  <div class="bq-video-scrub__cadre">
    <div class="bq-video-scrub__camera">
      <video muted playsinline preload="metadata" poster="travelling-poster.jpg" src="travelling.mp4"
             aria-label="Ce que montre la vidéo"></video>
      <!-- facultatif : la première image en haute définition, même cadrage -->
      <img class="bq-video-scrub__plate" src="travelling-hd.jpg" width="2400" height="1350" alt="">
    </div>
    <div class="bq-video-scrub__contenu">…texte posé sur la vidéo…</div>
  </div>
</section>
```

La vidéo n'est chargée en entier que lorsque la section approche de l'écran. Tant qu'aucune image
n'est en cache, le poster (ou l'image plate) reste affiché. L'image plate se fond dans l'image 0
de la vidéo pendant que la courbe la garde encore sur cette image : aucun saut au départ, à
condition que les deux aient le même cadrage.

Évènements émis sur la racine : `bq:video-scrub:cache` (`{ faites, total }`) et
`bq:video-scrub:pret` (`{ mode, images }`). Changer le `src` de la vidéo relance le cache tout seul.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-video-scrub-hauteur` | `300vh` | hauteur de la section quand la pièce marche seule |
| `--bq-video-scrub-ratio` | `16 / 9` | ratio du cadre sans JS et en mouvement réduit |
| `data-bq-video-scrub-fps` | `24` | images en cache par seconde de vidéo |
| `data-bq-video-scrub-largeur` | `1600` | largeur des images en cache |
| `data-bq-video-scrub-max` | `360` | plafond d'images (au-delà, la cadence baisse) |
| `data-bq-video-scrub-courbe` | `ease` | `lineaire` pour un temps proportionnel au scroll |
| `data-bq-video-scrub-mode` | `cache` | `direct` : cale la vidéo elle-même |
| `data-bq-video-scrub-passation="de a"` | automatique | plage de fondu de l'image plate |
| `data-bq-point="30% 60%"` | `50% 50%` | point d'intérêt (sur la vidéo, l'image plate ou la racine) |
| `--bq-video-scrub-voile` | `0` | voile sous le texte ; `0.6` pour du texte clair sur une image claire |
| `--bq-video-scrub-debord` | `-9% -3% -3%` | débord de la caméra |
| `--bq-video-scrub-descente`, `-recul` | `6vh`, `0.02` | léger recul de la caméra au début |
| `--bq-video-scrub-pointeur-x` / `-y` | `-18px` / `-12px` | suivi du pointeur (dans une scène) |
| `data-bq-pilote="externe"` | absent | attend `progres(p)` et remplit son parent |

`BQ.videoScrub.init(racine, { pilote, fps, largeur, courbe, mode, passation, maxImages })` renvoie
`{ destroy, progres(p), etat() }`.

## Variantes

- Dans une scène épinglée : `data-bq-scene="0.05 0.70" data-bq-scene-piece` sur la racine, posée
  en premier calque. Elle remplit la scène et suit sa plage ; le pointeur lui arrive par `--bq-sx`.
- `data-bq-video-scrub-mode="direct"` : pas de cache, la vidéo est calée en direct. À réserver aux
  fichiers encodés avec une image clé par image.

## Accessibilité et mouvement réduit

Avec `prefers-reduced-motion: reduce`, ou sans JS : un cadre au ratio réservé qui montre le poster
(ou l'image plate), sans épinglage ni lecture. La vidéo est muette, hors tabulation ; décrire ce
qu'elle montre dans `aria-label`. Le canvas est décoratif (`aria-hidden`). Texte posé dessus :
régler `--bq-video-scrub-voile` pour tenir 4,5:1.

## Performance

Le cache pèse environ 100 à 150 ko par image en 1600 px : compter 15 à 40 Mo de mémoire pour 5 à
10 s. Canvas limité à 1,5 fois la densité de l'écran. Aucune boucle quand la pièce est pilotée ;
seule, sa boucle rAF s'arrête hors écran et onglet caché. Encoder la vidéo en H.264, 1280 à 1920 px
de large, sans piste audio ; sur mobile, baisser `data-bq-video-scrub-largeur` et `-fps`.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function VideoScrub({ src, poster }) {
  const ref = useRef(null);
  useEffect(() => {
    const v = window.BQ.videoScrub.init(ref.current);
    return () => v.destroy();
  }, [src]);
  return (
    <section ref={ref} className="bq-video-scrub" data-bq-video-scrub>
      <div className="bq-video-scrub__cadre">
        <div className="bq-video-scrub__camera">
          <video muted playsInline preload="metadata" poster={poster} src={src} />
        </div>
      </div>
    </section>
  );
}
```

## La démo

Tant qu'aucune vidéo n'est fournie, `demo.html` en fabrique une de trois secondes (canvas animé et
MediaRecorder). « Mes photos » accepte une vidéo, ou une photo dont la démo tire un travelling.
Cette colle ne fait pas partie de la pièce.
