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
    <div class="bq-zoom-hero__media">
      <img src="…" alt="…" fetchpriority="high">
      <!-- ou : <video src="…" autoplay muted loop playsinline></video> -->
    </div>
    <div class="bq-zoom-hero__contenu">
      <h1>…</h1>
    </div>
  </div>
</section>
```

Le média remplit le cadre (`object-fit: cover`). Le titre est posé par-dessus, en bas : choisir
une image assez sombre à cet endroit, ou ajouter un voile, pour garder un contraste AA. Ne pas
mettre de `padding` vertical sur `.bq-zoom-hero` : sa hauteur est la course de l'effet.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-zoom-hero-echelle` | `0.72` | taille finale de la carte, en part de l'écran |
| `--bq-zoom-hero-rayon` | `28px` | arrondi final de la carte, tel qu'il apparaît à l'écran |
| `--bq-zoom-hero-course` | `220vh` | hauteur de la section : au-delà de 100vh, c'est la distance de scroll que dure l'effet |
| `--bq-zoom-hero-ancrage` | `50%` | point vertical vers lequel la carte se réduit (`0%` = collée en haut) |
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
doit être muette, sans son indispensable, et l'image doit porter un `alt`.

## Performance

N'anime que `transform`, `clip-path` et `opacity`. Chemin natif (Chrome et Edge 115+, Safari 26+) :
aucun JS ne tourne. Repli : position et course mesurées au chargement et à chaque changement de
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
