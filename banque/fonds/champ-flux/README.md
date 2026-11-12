# Champ de flux

## Ce que ça fait

Lâche des particules dans un champ de directions tiré d'un bruit simplex : elles dessinent des
filets qui s'estompent derrière elles, comme de la fumée dans une soufflerie ou du courant sur une
carte. Le nombre de particules suit la surface du bloc et tombe de moitié sur mobile.

## Quand s'en servir / quand l'éviter

- Oui : hero d'un atelier de detailing ou de carrosserie (l'air sur la tôle), d'un loueur de
  voiliers (vent, courant), d'un portfolio technique ; fond d'une section courte.
- Non : derrière un texte long (le mouvement est plus présent que sur les autres fonds), avec
  plus de deux instances visibles à la fois, ou avec une densité forte et une opacité pleine.

## Intégration

```html
<link rel="stylesheet" href="champ-flux.css">
<script src="champ-flux.js" defer></script>

<section style="position: relative; isolation: isolate;">
  <div data-bq-flux></div>
  <h1>…</h1>
</section>
```

Le conteneur se place en `position: absolute; inset: 0; z-index: -1` : le parent doit porter
`position: relative` et `isolation: isolate`.

## Réglages

Chaque réglage existe en attribut `data-bq-flux-<nom>` (relu à chaud) et en option de
`BQ.flux.init(el, { nom: valeur })`. L'attribut l'emporte.

| Réglage | Défaut | Effet |
|---|---|---|
| `densite` | `6` | particules pour 10 000 px² (moitié moins sous 700 px ou au tactile) |
| `max` | `1400` | plafond du nombre de particules |
| `vitesse` | `1` | vitesse des particules (1 = 70 px par seconde) |
| `taille` | `380` | taille des tourbillons en pixels CSS |
| `estompe` | `0.03` | part effacée à chaque image : bas, longues traces ; haut, traits courts |
| `epaisseur` | `1` | épaisseur du trait en pixels |
| `opacite` | `0.5` | opacité du trait |
| `accent` | `0.12` | part des particules dans la couleur d'accent, de 0 à 1 |
| `evolution` | `1` | vitesse à laquelle le champ lui-même change, `0` pour un champ fixe |
| `graine` | `3` | change le champ |
| `dpr` | `1.5` | plafond de densité de pixels |
| `trait` ou `--bq-flux-trait` | `var(--c-texte-doux)` | couleur des traces |
| `couleur-accent` (option `couleurAccent`) ou `--bq-flux-accent` | `var(--c-accent)` | couleur des traces d'accent |
| `--bq-flux-fond` | `transparent` | couleur de fond du conteneur |

## Variantes

- Soufflerie : `estompe="0.015"`, `taille="520"`, section sombre et trait gris clair.
- Pluie fine : `taille="1200"`, `estompe="0.15"`, `densite="10"`.
- Sans accent : `accent="0"`.

## Accessibilité et mouvement réduit

Canvas décoratif (`aria-hidden`, aucun clic capté). Avec `prefers-reduced-motion: reduce`, le
champ est dessiné une seule fois en lignes de courant immobiles. Sans JS, il ne reste que la
couleur de fond. Garder l'opacité sous 0.6 quand du texte passe par-dessus.

## Performance

Une évaluation de bruit et un segment par particule et par image, deux `stroke` en tout :
environ 700 particules pour un hero de 1400 par 800. L'estompage utilise `destination-out` pour
garder le canvas transparent ; il laisse à la longue un voile très léger (moins de 7 % de la
couleur du trait) qui dessine le champ. Boucle suspendue hors écran et onglet caché. Un
redimensionnement efface les traces en cours.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Flux(props) {
  const ref = useRef(null);
  useEffect(() => {
    const f = window.BQ.flux.init(ref.current);
    return () => f.destroy();
  }, []);
  return <div ref={ref} data-bq-flux {...props} />;
}
```

Charger `champ-flux.js` une fois (`<Script src strategy="afterInteractive">` ou copie dans
`public/`), ou transformer l'IIFE en module en exportant `init`.
