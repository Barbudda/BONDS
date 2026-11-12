# Champ ASCII

## Ce que ça fait

Remplit le fond d'une grille de caractères dont la densité suit un bruit lent : des plages de
points, de tirets et de dièses qui dérivent. Autour de la souris, les caractères s'épaississent
et prennent la couleur d'accent.

## Quand s'en servir / quand l'éviter

- Oui : portfolio de développeur, studio technique, page d'un outil, pied de page ; quand le
  thème a déjà une police mono qui a du caractère.
- Non : site d'artisan ou de restaurant (le registre « machine » n'a rien à y faire), sous un
  texte long à pleine opacité, ou habillé en fausse fenêtre de terminal.

## Intégration

```html
<link rel="stylesheet" href="ascii.css">
<script src="ascii.js" defer></script>

<section style="position: relative; isolation: isolate;">
  <div data-bq-ascii></div>
  <h1>…</h1>
</section>
```

Le conteneur se place en `position: absolute; inset: 0; z-index: -1` : le parent doit porter
`position: relative` et `isolation: isolate`. Le curseur est suivi à l'échelle de la fenêtre :
le fond réagit même quand la souris survole le contenu posé dessus.

## Réglages

Chaque réglage existe en attribut `data-bq-ascii-<nom>` (relu à chaud) et en option de
`BQ.ascii.init(el, { nom: valeur })`. L'attribut l'emporte.

| Réglage | Défaut | Effet |
|---|---|---|
| `taille` | `14` | corps des caractères en pixels |
| `motif` | `260` | taille des plages de densité en pixels CSS |
| `vitesse` | `1` | vitesse de la dérive, `0` pour figer |
| `cadence` | `12` | images par seconde : bas, effet saccadé assumé |
| `contraste` | `1.6` | haut, plus de vide entre les plages |
| `curseur` | `180` | rayon d'influence de la souris en pixels, `0` pour la couper |
| `opacite` | `0.45` | opacité de tout le champ |
| `rampe` | `" .:-=+*#%"` | caractères du plus vide au plus plein |
| `police` ou `--bq-ascii-police` | `var(--f-mono)` | police de la grille |
| `graine` | `11` | change le motif |
| `dpr` | `2` | plafond de densité de pixels (le texte demande de la netteté) |
| `instant` | `30` | moment affiché quand le mouvement est réduit |
| `trait` ou `--bq-ascii-trait` | `var(--c-texte-doux)` | couleur des caractères |
| `accent` ou `--bq-ascii-accent` | `var(--c-accent)` | couleur autour du curseur |
| `--bq-ascii-fond` | `transparent` | couleur de fond du conteneur |

## Variantes

- Blocs : `data-bq-ascii-rampe=" ░▒▓"`, `taille="18"`, `cadence="8"`.
- Binaire : `data-bq-ascii-rampe=" 01"`, `contraste="2.4"`.
- Sans curseur : `data-bq-ascii-curseur="0"`.

## Accessibilité et mouvement réduit

Les caractères sont dessinés dans un canvas `aria-hidden` : aucun lecteur d'écran ne les lit, et
aucun clic n'est capté. Avec `prefers-reduced-motion: reduce`, une seule image est dessinée et le
curseur n'a plus d'effet. Au tactile, le fond ne réagit pas au doigt. Sans JS, il ne reste que
la couleur de fond. Tenir l'opacité sous 0.5 quand du texte passe par-dessus.

## Performance

La grille est recalculée 12 fois par seconde seulement, et seules les cases dont le caractère a
changé sont redessinées (quelques centaines sur environ 7 000 pour un grand écran). Boucle
suspendue hors écran et onglet caché. Un corps de 8 px sur un écran 4K multiplie les cases :
rester à 12 px ou plus. La grille est remesurée quand la police du thème finit de charger.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Ascii(props) {
  const ref = useRef(null);
  useEffect(() => {
    const a = window.BQ.ascii.init(ref.current);
    return () => a.destroy();
  }, []);
  return <div ref={ref} data-bq-ascii {...props} />;
}
```

Charger `ascii.js` une fois (`<Script src strategy="afterInteractive">` ou copie dans
`public/`), ou transformer l'IIFE en module en exportant `init`.
