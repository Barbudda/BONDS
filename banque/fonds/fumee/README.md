# Fumée

## Ce que ça fait

Fait monter des volutes très lentes, dans une seule teinte posée sur la couleur de fond. C'est
un bruit fractal déformé par lui-même (domain warping), calculé en shader WebGL à demi-résolution
puis lissé par le navigateur.

## Quand s'en servir / quand l'éviter

- Oui : hero d'une maison de thé, d'un restaurant, d'un spa, d'un artisan parfumeur ; page
  d'accueil sobre où l'on veut une présence sans image.
- Non : avec une teinte contrastée (on obtient un nuage de démo), sur une page où un autre fond
  animé est visible, ou derrière un contenu qui demande de la concentration (tarifs, formulaire).

## Intégration

```html
<link rel="stylesheet" href="fumee.css">
<script src="fumee.js" defer></script>

<section style="position: relative; isolation: isolate;">
  <div data-bq-fumee></div>
  <h1>…</h1>
</section>
```

Le conteneur se place en `position: absolute; inset: 0; z-index: -1` : le parent doit porter
`position: relative` et `isolation: isolate`.

## Réglages

Chaque réglage existe en attribut `data-bq-fumee-<nom>` (relu à chaud) et en option de
`BQ.fumee.init(el, { nom: valeur })`. L'attribut l'emporte.

| Réglage | Défaut | Effet |
|---|---|---|
| `vitesse` | `1` | vitesse générale, `0` pour figer |
| `taille` | `520` | taille des volutes en pixels CSS |
| `intensite` | `1` | présence de la teinte |
| `torsion` | `2.6` | force de la déformation : `0` donne un simple nuage |
| `montee` | `1` | dérive vers le haut, négatif pour descendre |
| `echelle` | `0.5` | résolution interne (la fumée est floue : 0.5 suffit) |
| `dpr` | `1.5` | plafond de densité de pixels |
| `instant` | `30` | moment affiché quand le mouvement est réduit |
| `fond` ou `--bq-fumee-fond` | `var(--c-fond)` | couleur de fond |
| `teinte` ou `--bq-fumee-teinte` | `var(--c-trait)` | couleur de la fumée |

## Variantes

- Vapeur claire (défaut) : presque ton sur ton, à peine visible.
- Encens : `data-bq-fumee-fond="#191715" data-bq-fumee-teinte="#6b6257"`, texte clair.
- Brume large : `taille="900"`, `torsion="1.5"`, `montee="0"`.

## Accessibilité et mouvement réduit

Canvas décoratif (`aria-hidden`, aucun clic capté). Avec `prefers-reduced-motion: reduce`, une
seule image est rendue. Sans JS ou sans WebGL, deux nappes CSS statiques dans la même teinte
prennent la place. Le texte doit tenir le contraste AA sur la teinte comme sur le fond.

## Performance

C'est la pièce la plus coûteuse des fonds : quinze évaluations de bruit par pixel. D'où le rendu
à demi-résolution par défaut et la densité plafonnée à 1.5. Sur mobile d'entrée de gamme, passer
`echelle` à `0.35`. Boucle suspendue hors écran et onglet caché, contexte WebGL libéré par
`destroy()`.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Fumee(props) {
  const ref = useRef(null);
  useEffect(() => {
    const f = window.BQ.fumee.init(ref.current);
    return () => f.destroy();
  }, []);
  return <div ref={ref} data-bq-fumee {...props} />;
}
```

Charger `fumee.js` une fois (`<Script src strategy="afterInteractive">` ou copie dans
`public/`), ou transformer l'IIFE en module en exportant `init`.
