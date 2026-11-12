# Courbes de niveau

## Ce que ça fait

Trace les lignes topographiques d'un relief imaginaire qui se déforme très lentement. Le relief
est un bruit simplex, les lignes sont extraites par marching squares et dessinées sur un canvas
2D transparent, avec une courbe maîtresse plus épaisse à intervalle régulier.

## Quand s'en servir / quand l'éviter

- Oui : paysagiste, architecte, géomètre, guide de montagne, club de voile (lecture « carte
  marine » sur fond sombre), page d'étude de cas d'un portfolio.
- Non : avec un trait contrasté sous du texte courant, ou sur un site sans lien avec le terrain,
  la carte ou le relevé : le motif porte un sens, il ne décore pas n'importe quoi.

## Intégration

```html
<link rel="stylesheet" href="courbes-niveau.css">
<script src="courbes-niveau.js" defer></script>

<section style="position: relative; isolation: isolate;">
  <div data-bq-niveaux></div>
  <h1>…</h1>
</section>
```

Le conteneur se place en `position: absolute; inset: 0; z-index: -1` : le parent doit porter
`position: relative` et `isolation: isolate`. Écrire la balise sans espace à l'intérieur : le
repli sans JS s'appuie sur `:empty`.

## Réglages

Chaque réglage existe en attribut `data-bq-niveaux-<nom>` (relu à chaud) et en option de
`BQ.niveaux.init(el, { nom: valeur })`. L'attribut l'emporte.

| Réglage | Défaut | Effet |
|---|---|---|
| `niveaux` | `10` | nombre de courbes entre le creux et le sommet |
| `taille` | `460` | taille des collines en pixels CSS |
| `maille` | `14` | pas de la grille de calcul : plus petit, courbes plus lisses et plus chères |
| `vitesse` | `1` | vitesse de la déformation, `0` pour figer |
| `epaisseur` | `1` | épaisseur du trait en pixels |
| `maitresse` | `5` | une courbe épaisse toutes les n, `0` pour aucune |
| `opacite` | `1` | opacité du tracé |
| `graine` | `7` | change le relief |
| `dpr` | `1.5` | plafond de densité de pixels |
| `instant` | `40` | moment affiché quand le mouvement est réduit |
| `trait` ou `--bq-niveaux-trait` | `var(--c-trait)` | couleur des courbes |
| `--bq-niveaux-fond` | `transparent` | couleur de fond du conteneur |

## Variantes

- Carte marine : section sombre, `data-bq-niveaux-trait="#4d6672"`, `niveaux="16"`.
- Relevé fin : `niveaux="20"`, `maille="10"`, `epaisseur="0.75"`.
- Estampe : `niveaux="5"`, `taille="800"`, `maitresse="0"`.

## Accessibilité et mouvement réduit

Canvas décoratif (`aria-hidden`, aucun clic capté). Avec `prefers-reduced-motion: reduce`, une
seule image est dessinée. Sans JS, le conteneur montre des cercles concentriques fixes en CSS.
Avec le trait par défaut (`--c-trait`), le texte posé dessus garde son contraste.

## Performance

Le relief est recalculé sur une grille de 14 px (environ 6 000 points pour un écran de 1400 par
800) et redessiné une image sur deux, soit 30 fois par seconde : le mouvement est trop lent pour
voir la différence. Deux `stroke` par image. Boucle suspendue hors écran et onglet caché. Sur
mobile modeste, monter `maille` à `20`.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Niveaux(props) {
  const ref = useRef(null);
  useEffect(() => {
    const n = window.BQ.niveaux.init(ref.current);
    return () => n.destroy();
  }, []);
  return <div ref={ref} data-bq-niveaux {...props} />;
}
```

Charger `courbes-niveau.js` une fois (`<Script src strategy="afterInteractive">` ou copie dans
`public/`), ou transformer l'IIFE en module en exportant `init`.
