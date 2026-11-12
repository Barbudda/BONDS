# Caustiques

## Ce que ça fait

Dessine le filet de lumière que le soleil projette au fond de l'eau, en mouvement lent. C'est un
shader WebGL sur un seul triangle, dont les trois couleurs sont lues dans les variables du thème.

## Quand s'en servir / quand l'éviter

- Oui : hero d'une école de voile, d'un loueur de bateaux, d'une piscine, d'un spa ; bandeau
  d'ambiance entre deux sections.
- Non : derrière un long texte courant (le mouvement distrait), sur plusieurs sections visibles
  en même temps, ou quand une vraie photo du lieu existe : elle dira plus.

## Intégration

```html
<link rel="stylesheet" href="caustiques.css">
<script src="caustiques.js" defer></script>

<section style="position: relative; isolation: isolate;">
  <div data-bq-caustiques></div>
  <h1>…</h1>
</section>
```

Le conteneur se place en `position: absolute; inset: 0; z-index: -1` : le parent doit porter
`position: relative` et `isolation: isolate`. Le script y insère un `<canvas aria-hidden>`.

## Réglages

Chaque réglage existe en attribut `data-bq-caustiques-<nom>` (relu à chaud) et en option de
`BQ.caustiques.init(el, { nom: valeur })`. L'attribut l'emporte.

| Réglage | Défaut | Effet |
|---|---|---|
| `vitesse` | `1` | vitesse du mouvement, `0` pour figer |
| `taille` | `320` | taille du motif en pixels CSS |
| `intensite` | `0.6` | force de la lumière |
| `finesse` | `8` | finesse du filet : bas, nappes larges ; haut, traits fins |
| `profondeur` | `0.2` | part de la teinte dans les creux |
| `echelle` | `1` | résolution interne (0.5 : deux fois moins de pixels par côté) |
| `dpr` | `1.5` | plafond de densité de pixels |
| `instant` | `8` | moment affiché quand le mouvement est réduit |
| `fond` ou `--bq-caustiques-fond` | `var(--c-surface-2)` | couleur de l'eau |
| `lumiere` ou `--bq-caustiques-lumiere` | `var(--c-fond)` | couleur du filet |
| `teinte` ou `--bq-caustiques-teinte` | `var(--c-accent)` | couleur des creux |

## Variantes

- Sable clair (défaut) : les couleurs du thème, lumière plus claire que le fond.
- Lagon : `data-bq-caustiques-fond="#1f4a4d" data-bq-caustiques-lumiere="#8fc7bf"
  data-bq-caustiques-teinte="#12303a"`, texte clair par-dessus.
- Fond de piscine : `finesse="14"`, `taille="220"`, `intensite="0.9"`.

## Accessibilité et mouvement réduit

Le canvas est décoratif (`aria-hidden`, aucun clic capté). Avec `prefers-reduced-motion: reduce`,
une seule image est rendue (réglage `instant`) et la boucle ne tourne pas. Sans JS ou sans WebGL,
le conteneur garde un fond CSS statique aux mêmes couleurs. Vérifier le contraste du texte sur la
couleur de lumière comme sur la couleur de fond.

## Performance

Quatre évaluations de bruit par pixel, densité plafonnée à 1.5. La boucle s'arrête hors écran
(IntersectionObserver) et onglet caché. Sur un GPU intégré avec un hero très large, passer
`echelle` à `0.6` : le motif est doux, la perte ne se voit pas. `destroy()` libère le contexte
WebGL.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Caustiques(props) {
  const ref = useRef(null);
  useEffect(() => {
    const c = window.BQ.caustiques.init(ref.current);
    return () => c.destroy();
  }, []);
  return <div ref={ref} data-bq-caustiques {...props} />;
}
```

Charger `caustiques.js` une fois (`<Script src strategy="afterInteractive">` ou copie dans
`public/`), ou transformer l'IIFE en module en exportant `init`.
