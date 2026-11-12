# Révélation au scroll

## Ce que ça fait

Fait entrer un bloc ou ses enfants quand il arrive à l'écran : montée courte, fondu ou découverte
par masque, en décalé. Un seul IntersectionObserver, aucun écouteur de scroll.

## Quand s'en servir / quand l'éviter

- Oui : listes, grilles, titres de section, images de galerie, une fois par section.
- Non : sur chaque paragraphe d'une page longue (fatigue), sur le contenu au-dessus de la ligne de
  flottaison (il doit être là tout de suite, sinon le LCP en pâtit), dans un formulaire.

## Intégration

```html
<link rel="stylesheet" href="reveal-au-scroll.css">
<script src="reveal-au-scroll.js" defer></script>

<ul data-bq-reveal data-bq-reveal-decalage="90ms">
  <li>…</li><li>…</li><li>…</li>
</ul>
<img data-bq-reveal="masque" src="…" alt="…">
```

Les enfants directs sont décalés. Un élément sans enfant se révèle lui-même. Pour forcer ce mode
sur un élément qui a des enfants : `data-bq-reveal-seul`.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-reveal` | `monte` | `monte`, `fondu` ou `masque` |
| `data-bq-reveal-decalage` | `70ms` | écart entre deux enfants |
| `--bq-reveal-distance` | `28px` | longueur de la montée |
| `--bq-reveal-duree` | `var(--d-tres-lent)` = 900 ms | durée de l'entrée |
| `BQ.reveal.init(el, { seuil })` | `0.15` | part visible qui déclenche |
| `BQ.reveal.init(el, { marge })` | `0px 0px -8% 0px` | déclenche un peu avant le bas de l'écran |
| `BQ.reveal.init(el, { unique: false })` | `true` | rejoue à chaque passage |

## Variantes

- `data-bq-reveal="masque"` sur une image : découverte de bas en haut, plus éditoriale.
- Raccourcir `--bq-reveal-distance` à `12px` pour une interface dense (dashboard, docs).

## Accessibilité et mouvement réduit

Avec `prefers-reduced-motion: reduce`, tout est visible d'emblée, sans transition. Sans JS, rien
n'est caché : l'état caché n'existe que sous `html.bq-reveal-pret`, classe posée par le script.

## Performance

N'anime que `opacity`, `transform` et `clip-path`. L'observer se débranche de chaque élément après
son entrée (`unique`). Aucun coût après la première lecture de la page.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Revele({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const r = window.BQ.reveal.init(ref.current);
    return () => r.destroy();
  }, []);
  return <div ref={ref} data-bq-reveal>{children}</div>;
}
```

Charger `reveal-au-scroll.js` une fois (par `<Script src strategy="afterInteractive">` ou en le
copiant dans `public/`), ou transformer l'IIFE en module : remplacer `BQ.reveal = { init }` par
`export { init }`.
