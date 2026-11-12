# Brume

## Ce que ça fait

Un banc de brouillard en trois couches : une nappe en dégradé et deux voiles de bruit SVG
(feTurbulence) qui dérivent lentement, le tout masqué en ellipse. Le bruit sert de masque, donc la
couleur vient du CSS : celle du thème, ou la vôtre.

## Quand s'en servir / quand l'éviter

- Oui : sur une photo de mer, de montagne ou d'atelier pour lui donner de la profondeur ; au pied
  d'une section pour adoucir une coupure ; comme calque d'une scène épinglée.
- Non : derrière du texte à faible contraste ; sur toute une page ; pour faire de la fumée qui
  monte (voir `fonds/fumee`).

## Intégration

```html
<link rel="stylesheet" href="brume.css">
<script src="brume.js" defer></script>

<section style="position: relative; overflow: hidden">
  <img src="baie.jpg" alt="…">
  <div data-bq-brume></div>
  <h1 style="position: relative; z-index: 2">…</h1>
</section>
```

Le script fabrique les trois couches, met la dérive en pause hors écran et fait glisser le banc
quand la section arrive à l'écran. Sans script, écrire les couches soi-même :

```html
<div class="bq-brume" aria-hidden="true">
  <span class="bq-brume__nappe"></span>
  <span class="bq-brume__voile bq-brume__voile--1"></span>
  <span class="bq-brume__voile bq-brume__voile--2"></span>
</div>
```

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-brume-couleur` | `--c-fond` | teinte claire du banc (ou `data-bq-brume-couleur`) |
| `--bq-brume-couleur-2` | `--c-surface-2` | teinte de fond du banc (ou `data-bq-brume-couleur-2`) |
| `--bq-brume-x`, `-y` | `-8vw`, `-6vh` | position du banc dans son parent |
| `--bq-brume-largeur`, `-hauteur` | `56vw`, `60vh` | taille du banc |
| `data-bq-brume-cote` | `gauche` | `droite`, `haut`, `bas` : côté d'où il entre |
| `--bq-brume-glisse-x`, `-glisse-y` | `18vw`, `0vh` | distance de l'entrée |
| `--bq-brume-duree` | `1800ms` | durée de l'entrée quand la pièce marche seule |
| `--bq-brume-opacite` | `1` | densité générale |
| `--bq-brume-nappe` | `0.8` | opacité de la nappe |
| `--bq-brume-derive-1`, `-derive-2` | `26s`, `19s` | durées de dérive des voiles |
| `--bq-brume-masque` | ellipse | masque du banc |
| `--bq-brume-pointeur-x`, `-y` | `-10vw`, `-6px` | suivi du pointeur (dans une scène) |
| `--bq-brume-z` | `auto` | empilement |
| `data-bq-pilote="externe"` | absent | attend `progres(k)` |

`BQ.brume.init(racine, { pilote, couleur, couleur2 })` renvoie `{ destroy, progres(k) }`.

## Variantes

- `bq-brume--bandeau` : nappe pleine largeur au pied d'une section, à combiner avec
  `data-bq-brume-cote="bas"`.
- Version sombre : `data-bq-brume-couleur="#3d4b50" data-bq-brume-couleur-2="#28343a"` sur un fond
  presque noir.
- Dans une scène épinglée : `data-bq-scene="0.38 0.47" data-bq-scene-courbe="ease"` suffit. Le
  banc lit `--bq-k` en CSS, sans appel de script. Pour le dissiper :
  `style="--bq-brume-opacite: calc(1 - var(--bq-sortie, 0))"`.

## Accessibilité et mouvement réduit

Décor pur : `aria-hidden="true"` (posé par le script), aucun clic capté. Avec
`prefers-reduced-motion: reduce`, le banc est en place et immobile : ni entrée ni dérive. Garder le
texte au-dessus du banc (`z-index`) et vérifier son contraste sur la teinte la plus claire.

## Performance

Le bruit est une image SVG en data-URI, calculée une fois par le navigateur ; ensuite seuls
`transform` et `opacity` bougent. Pas de canvas, pas de WebGL, pas de boucle rAF. Trois couches
floutées et masquées : éviter d'en poser plus de deux par écran, et réduire la taille du banc sur
mobile.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Brume(props) {
  const ref = useRef(null);
  useEffect(() => {
    const b = window.BQ.brume.init(ref.current);
    return () => b.destroy();
  }, []);
  return <div ref={ref} data-bq-brume {...props} />;
}
```
