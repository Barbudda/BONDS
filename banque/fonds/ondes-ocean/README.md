# Ondes océan

## Ce que ça fait

Trace une houle stylisée en lignes fines sur un canvas 2D transparent. Deux vues : de haut (les
lignes de crête descendent vers le rivage, comme depuis la falaise) ou de profil (quelques vagues
en coupe).

## Quand s'en servir / quand l'éviter

- Oui : hero ou pied de page d'une école de surf, d'un shaper, d'un club nautique, d'un gîte en
  bord de mer ; séparateur d'ambiance entre deux sections.
- Non : avec un trait épais et opaque (on perd la sobriété), derrière un tableau de tarifs, ou
  sur un site sans rapport avec l'eau.

## Intégration

```html
<link rel="stylesheet" href="ondes-ocean.css">
<script src="ondes-ocean.js" defer></script>

<section style="position: relative; isolation: isolate;">
  <div data-bq-ondes></div>
  <h1>…</h1>
</section>
```

Le conteneur se place en `position: absolute; inset: 0; z-index: -1` : le parent doit porter
`position: relative` et `isolation: isolate`. Écrire la balise sans espace à l'intérieur
(`<div data-bq-ondes></div>`) : le repli sans JS s'appuie sur `:empty`.

## Réglages

Chaque réglage existe en attribut `data-bq-ondes-<nom>` (relu à chaud) et en option de
`BQ.ondes.init(el, { nom: valeur })`. L'attribut l'emporte.

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-ondes` (ou option `vue`) | `haut` | `haut` ou `profil` |
| `lignes` | `22` (haut), `5` (profil) | nombre de lignes |
| `amplitude` | `1` | hauteur des ondulations |
| `longueur` | `520` | longueur d'onde en pixels CSS |
| `vitesse` | `1` | vitesse, `0` pour figer |
| `epaisseur` | `1` | épaisseur du trait en pixels |
| `opacite` | `0.3` | opacité maximale du trait |
| `dpr` | `1.5` | plafond de densité de pixels |
| `instant` | `10` | moment affiché quand le mouvement est réduit |
| `trait` ou `--bq-ondes-trait` | `var(--c-texte)` | couleur des lignes |
| `--bq-ondes-fond` | `transparent` | couleur de fond du conteneur |

## Variantes

- `data-bq-ondes="profil"` : vagues en coupe, à placer dans la moitié basse d'une section.
- Mer d'huile : `amplitude="0.4"`, `vitesse="0.5"`.
- Trait dans l'accent : `data-bq-ondes-trait="var(--c-accent)"`, `opacite="0.55"`.

## Accessibilité et mouvement réduit

Canvas décoratif (`aria-hidden`, aucun clic capté). Avec `prefers-reduced-motion: reduce`, une
seule image est dessinée. Sans JS, le conteneur montre des lignes d'horizon fixes en CSS. À 30 %
d'opacité le trait ne gêne pas la lecture ; au-delà de 60 %, éviter de poser du petit texte
dessus.

## Performance

Quelques milliers de segments par image, un seul `stroke` par ligne. Densité plafonnée à 1.5,
boucle suspendue hors écran et onglet caché. Au-delà de 40 lignes sur un très grand écran,
baisser `dpr` à `1`.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Ondes({ vue = "haut", ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    const o = window.BQ.ondes.init(ref.current);
    return () => o.destroy();
  }, []);
  return <div ref={ref} data-bq-ondes={vue} {...props} />;
}
```

Charger `ondes-ocean.js` une fois (`<Script src strategy="afterInteractive">` ou copie dans
`public/`), ou transformer l'IIFE en module en exportant `init`.
