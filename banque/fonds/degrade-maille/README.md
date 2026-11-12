# Dégradé maille

## Ce que ça fait

Fait dériver très lentement quatre couleurs du thème les unes dans les autres, façon dégradé
« mesh », en shader WebGL. Un grain fin est ajouté dans le shader pour éviter les bandes dans
les zones plates.

## Quand s'en servir / quand l'éviter

- Oui : hero ou bandeau d'un restaurant, d'un salon, d'un studio, quand il n'y a pas encore de
  photo ; fond d'une page de réservation ou de contact.
- Non : avec des couleurs éloignées du thème (on retombe sur le dégradé de démo tech), avec un
  accent à pleine force, ou sur toute la hauteur d'une page longue.

## Intégration

```html
<link rel="stylesheet" href="degrade-maille.css">
<script src="degrade-maille.js" defer></script>

<section style="position: relative; isolation: isolate;">
  <div data-bq-maille></div>
  <h1>…</h1>
</section>
```

Le conteneur se place en `position: absolute; inset: 0; z-index: -1` : le parent doit porter
`position: relative` et `isolation: isolate`.

## Réglages

Chaque réglage existe en attribut `data-bq-maille-<nom>` (relu à chaud) et en option de
`BQ.maille.init(el, { nom: valeur })`. L'attribut l'emporte.

| Réglage | Défaut | Effet |
|---|---|---|
| `vitesse` | `1` | vitesse de la dérive, `0` pour figer |
| `douceur` | `1.3` | bas, couleurs très fondues ; haut, zones plus nettes |
| `deformation` | `0.35` | ondulation des frontières |
| `accent` | `0.22` | poids de la quatrième couleur, `0` pour un dégradé à trois couleurs |
| `grain` | `0.035` | amplitude du grain, `0` pour le retirer |
| `echelle` | `1` | résolution interne |
| `dpr` | `1.5` | plafond de densité de pixels |
| `instant` | `20` | moment affiché quand le mouvement est réduit |
| `c1` ou `--bq-maille-c1` | `var(--c-fond)` | couleur en haut à gauche |
| `c2` ou `--bq-maille-c2` | `var(--c-surface-2)` | couleur en haut à droite |
| `c3` ou `--bq-maille-c3` | `var(--c-accent-doux)` | couleur en bas à gauche |
| `c4` ou `--bq-maille-c4` | `var(--c-accent)` | couleur en bas à droite, pondérée par `accent` |

## Variantes

- Trois couleurs : `data-bq-maille-accent="0"`.
- Soir : quatre bruns ou quatre bleus sombres en attributs, `grain="0.05"`, texte clair.
- Aplats lisibles : `douceur="3"`, `deformation="0.6"`.

## Accessibilité et mouvement réduit

Canvas décoratif (`aria-hidden`, aucun clic capté). Avec `prefers-reduced-motion: reduce`, une
seule image est rendue et le grain ne scintille plus. Sans JS ou sans WebGL, un dégradé CSS
statique aux mêmes couleurs prend la place. Le texte doit tenir le contraste AA sur la plus
foncée comme sur la plus claire des quatre couleurs.

## Performance

Deux évaluations de bruit et quatre puissances par pixel : léger, même en pleine résolution.
Densité plafonnée à 1.5, boucle suspendue hors écran et onglet caché, contexte WebGL libéré par
`destroy()`. Baisser `echelle` grossit le grain : préférer baisser `dpr`.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Maille(props) {
  const ref = useRef(null);
  useEffect(() => {
    const m = window.BQ.maille.init(ref.current);
    return () => m.destroy();
  }, []);
  return <div ref={ref} data-bq-maille {...props} />;
}
```

Charger `degrade-maille.js` une fois (`<Script src strategy="afterInteractive">` ou copie dans
`public/`), ou transformer l'IIFE en module en exportant `init`.
