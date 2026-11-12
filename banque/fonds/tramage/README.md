# Tramage

## Ce que ça fait

Rend un dégradé, un disque ou des bandes de houle en deux couleurs seulement, avec une trame
ordonnée de Bayer 8 x 8 : l'aspect d'une impression risographique ou d'un vieux journal. Le
shader calcule un pixel par point de trame, agrandi ensuite sans lissage.

## Quand s'en servir / quand l'éviter

- Oui : hero d'un atelier, d'un shop, d'un événement, d'un portfolio graphique ; affiche en
  ligne ; fond de section quand on veut une présence graphique franche avec une seule encre.
- Non : sous un paragraphe posé du côté dense de la trame (illisible), avec un point de 1 px sur
  un écran à faible densité (scintillement), ou à côté d'un grain photo : deux textures se
  battent.

## Intégration

```html
<link rel="stylesheet" href="tramage.css">
<script src="tramage.js" defer></script>

<section style="position: relative; isolation: isolate;">
  <div data-bq-tramage></div>
  <h1>…</h1>
</section>
```

Le conteneur se place en `position: absolute; inset: 0; z-index: -1` : le parent doit porter
`position: relative` et `isolation: isolate`.

## Réglages

Chaque réglage existe en attribut `data-bq-tramage-<nom>` (relu à chaud) et en option de
`BQ.tramage.init(el, { nom: valeur })`. L'attribut l'emporte.

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-tramage` (ou option `forme`) | `degrade` | `degrade`, `soleil` ou `houle` |
| `point` | `3` | côté d'un point de trame en pixels CSS |
| `angle` | `270` | direction du dégradé en degrés (270 : encre vers le bas) |
| `contraste` | `1` | raideur du passage du papier à l'encre |
| `biais` | `-0.3` | négatif, moins d'encre ; positif, plus d'encre |
| `relief` | `0.35` | part de bruit qui fait vivre la trame |
| `vitesse` | `1` | vitesse de l'évolution, `0` pour figer |
| `x`, `y` | `0.7`, `0.6` | centre du soleil, de 0 à 1 (y vers le haut) |
| `rayon` | `0.3` | rayon du soleil, en part de la hauteur |
| `instant` | `12` | moment affiché quand le mouvement est réduit |
| `papier` ou `--bq-tramage-papier` | `var(--c-fond)` | couleur sans encre |
| `encre` ou `--bq-tramage-encre` | `var(--c-accent)` | couleur de l'encre |

## Variantes

- `data-bq-tramage="soleil"` : disque tramé, à placer à l'opposé du texte.
- `data-bq-tramage="houle"` : bandes ondulées, plus denses vers le bas.
- Gros point d'affiche : `point="6"`, `contraste="1.4"`.
- Encre sombre sur papier : `encre="var(--c-texte)"`, `biais="-0.4"`.

## Accessibilité et mouvement réduit

Canvas décoratif (`aria-hidden`, aucun clic capté). Avec `prefers-reduced-motion: reduce`, une
seule image est rendue. Sans JS ou sans WebGL, le conteneur montre des hachures CSS statiques
aux mêmes couleurs. Garder le texte sur la zone de papier ou sur un aplat : dans la trame à
50 %, aucun contraste de texte ne tient.

## Performance

Très léger : avec un point de 3 px, le canvas compte neuf fois moins de pixels que l'écran, et
la densité de pixels n'entre pas en jeu. Boucle suspendue hors écran et onglet caché, contexte
WebGL libéré par `destroy()`.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Tramage({ forme = "degrade", ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    const t = window.BQ.tramage.init(ref.current);
    return () => t.destroy();
  }, []);
  return <div ref={ref} data-bq-tramage={forme} {...props} />;
}
```

Charger `tramage.js` une fois (`<Script src strategy="afterInteractive">` ou copie dans
`public/`), ou transformer l'IIFE en module en exportant `init`.
