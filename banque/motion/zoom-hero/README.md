# Zoom hero

## Ce que ça fait

Un hero dont l'image ou la vidéo occupe tout l'écran, puis se réduit en carte aux coins arrondis
pendant que le visiteur scrolle, le titre s'effaçant en chemin. En CSS pur là où
`animation-timeline` existe ; ailleurs, un petit script prend le relais.

## Quand s'en servir / quand l'éviter

- Oui : la page d'accueil d'un lieu ou d'un produit qui a une vraie image forte (un bateau, une
  salle, un atelier). Une seule fois, tout en haut.
- Non : sans image de qualité (l'effet ne montre qu'elle), sur une page où le visiteur vient
  chercher une information rapide (contact, tarifs), dans une page déjà chargée en sections
  épinglées.
- Non : sous un ancêtre en `overflow: hidden` ou `auto` (le collage `sticky` ne marcherait pas).

## Intégration

```html
<link rel="stylesheet" href="zoom-hero.css">
<script src="zoom-hero.js" defer></script>

<section class="bq-zoom-hero" data-bq-zoom-hero>
  <div class="bq-zoom-hero__cadre">
    <div class="bq-zoom-hero__media" data-bq-point="50% 45%">
      <img src="voilier-1280.jpg"
           srcset="voilier-768.jpg 768w, voilier-1280.jpg 1280w, voilier-1920.jpg 1920w, voilier-2560.jpg 2560w"
           sizes="100vw"
           width="2560" height="1440" alt="Le voilier au mouillage devant la côte"
           fetchpriority="high" decoding="async">
    </div>
    <div class="bq-zoom-hero__contenu">
      <h1>Sortir en mer, pour une soirée ou une semaine</h1>
    </div>
  </div>
</section>
```

Avec une vidéo, seule ou posée sur la photo (la photo reste le premier affichage, la vidéo vient
par-dessus en fondu dès qu'elle peut jouer) :

```html
<div class="bq-zoom-hero__media">
  <img src="voilier-1280.jpg" srcset="…" sizes="100vw" width="2560" height="1440"
       alt="Le voilier au mouillage devant la côte" fetchpriority="high" decoding="async">
  <video muted loop playsinline preload="metadata" aria-hidden="true" tabindex="-1">
    <source src="voilier-720.webm" type="video/webm">
    <source src="voilier-720.mp4" type="video/mp4">
  </video>
</div>
```

Une vidéo seule prend `poster="voilier-1280.jpg"`. Pas besoin de l'attribut `autoplay` : le script
la lance quand le hero est à l'écran et la met en pause dès qu'il en sort.

Le média remplit le cadre (`object-fit: cover`). Le hero occupe tout l'écran : il n'y a pas de
ratio à régler, la place est réservée par `100svh`. Le titre est posé par-dessus, en bas, sur un
voile dégradé réglable (`--bq-zoom-hero-voile`). Ne pas mettre de `padding` vertical sur
`.bq-zoom-hero` : sa hauteur est la course de l'effet.

### Avec vos photos

- **Cadrage** : la même photo est recadrée en paysage sur ordinateur et en portrait sur téléphone.
  Poser `data-bq-point="50% 45%"` sur le sujet (sur l'image, la vidéo ou `.bq-zoom-hero__media`)
  pour qu'il reste à l'écran dans les deux cas, ou servir un recadrage vertical par
  `<picture><source media="(max-width: 700px)" srcset="voilier-portrait.jpg">`.
- **Poids conseillé** : c'est le LCP de la page. Variantes de 768 à 2560 px de large, 250 ko au
  plus pour la variante 1920 en AVIF ou WebP, `fetchpriority="high"`, jamais `loading="lazy"`.
- **Vidéo** : 6 à 12 s en boucle, 720p, sans piste son, 2 Mo au plus, `preload="metadata"`. Le
  script ajoute un bouton Pause dès qu'elle dure plus de 5 s (ou branche le vôtre :
  `<button data-bq-zoom-hero-pause>`). En mouvement réduit elle reste à l'arrêt sur la photo ou le
  poster, le bouton permet de la lancer.
- **Texte sur la photo** : le voile par défaut (`0.66`) tient 4,5:1 pour un texte clair sur une
  photo claire. Le baisser seulement si la photo est sombre en bas.
- **Chargement** : la teinte `--bq-photo-teinte` tient le cadre, la photo arrive en fondu ; si
  elle échoue, la teinte et le titre restent.
- **Combien** : une photo, une seule fois, tout en haut.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-zoom-hero-echelle` | `0.72` | taille finale de la carte, en part de l'écran |
| `--bq-zoom-hero-rayon` | `28px` | arrondi final de la carte, tel qu'il apparaît à l'écran |
| `--bq-zoom-hero-course` | `220vh` | hauteur de la section : au-delà de 100vh, c'est la distance de scroll que dure l'effet |
| `--bq-zoom-hero-ancrage` | `50%` | point vertical vers lequel la carte se réduit (`0%` = collée en haut) |
| `data-bq-point` (image, vidéo ou `.bq-zoom-hero__media`) | `50% 50%` | point d'intérêt gardé à l'écran au recadrage |
| `--bq-zoom-hero-voile` | `0.66` | opacité du voile sous le titre (`0` pour l'enlever) ; il s'efface avec le titre |
| `--bq-photo-teinte` | `var(--c-surface-2)` | couleur du cadre pendant le chargement et en cas d'échec |
| `--bq-zoom-hero-fondu` | `var(--d-lent)` = 520 ms | fondu de la photo au chargement, et de la vidéo sur la photo |
| `data-bq-zoom-hero-pause` (sur un `<button>`) | créé si vidéo > 5 s | votre propre bouton pause, à placer dans la section |
| `BQ.zoomHero.init(el, { libelles: { pause, lecture } })` | `Pause`, `Lecture` | textes du bouton |
| `BQ.zoomHero.init(el, { natif: false })` | `true` | force le repli JS (pour le tester dans Chrome) |

## Variantes

- Mobile : une carte moins réduite et une course plus courte,
  `@media (max-width: 700px) { .bq-zoom-hero { --bq-zoom-hero-echelle: 0.86; --bq-zoom-hero-course: 180vh; } }`.
- Effet bref : `--bq-zoom-hero-course: 160vh`.
- Carte qui remonte sous l'en-tête : `--bq-zoom-hero-ancrage: 12%`.

## Accessibilité et mouvement réduit

Avec `prefers-reduced-motion: reduce`, la section est un hero plein écran ordinaire : pas
d'épinglage, pas de réduction, titre visible. Sans JS et sans prise en charge native, même état.
Le titre reste dans le DOM et lisible par les lecteurs d'écran pendant qu'il s'efface. Une vidéo
est muette (le script le force), ne joue qu'à l'écran, reste à l'arrêt en mouvement réduit, et
reçoit un bouton Pause (`aria-pressed`) au-delà de 5 s. Quand elle double la photo, lui donner
`aria-hidden="true"` : c'est l'`alt` de la photo qui décrit le visuel.

## Performance

N'anime que `transform`, `clip-path` et `opacity`. Chemin natif (Chrome et Edge 115+, Safari 26+) :
aucune boucle JS ne tourne (le script ne s'occupe que du média : cadrage, chargement, vidéo). Repli : position et course mesurées au chargement et à chaque changement de
taille, boucle `requestAnimationFrame` uniquement quand la section est à l'écran, une seule
variable CSS écrite et seulement si elle change. L'image du hero est le LCP de la page : la
charger en priorité (`fetchpriority="high"`, pas de `loading="lazy"`).

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function ZoomHero({ media, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const r = window.BQ.zoomHero.init(ref.current);
    return () => r.destroy();
  }, []);
  return (
    <section ref={ref} className="bq-zoom-hero" data-bq-zoom-hero>
      <div className="bq-zoom-hero__cadre">
        <div className="bq-zoom-hero__media">{media}</div>
        <div className="bq-zoom-hero__contenu">{children}</div>
      </div>
    </section>
  );
}
```

Charger `zoom-hero.js` une fois (`<Script strategy="afterInteractive">`) ou transformer l'IIFE en
module : remplacer `BQ.zoomHero = { init }` par `export { init }`.
