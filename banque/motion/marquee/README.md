# Marquee

## Ce que ça fait

Un bandeau de texte ou de logos qui défile sans fin et sans raccord visible, en CSS pur. Le script
facultatif cale la vitesse en pixels par seconde (un bandeau long ne file pas plus vite qu'un
court), duplique la piste à votre place et ajoute une variante poussée par le scroll.

## Quand s'en servir / quand l'éviter

- Oui : produits de saison, liste de prestations, rangée de logos clients, bandeau d'infos
  pratiques, séparateur typographique entre deux sections.
- Non : pour une information que le visiteur doit lire en entier (horaires, promotion avec date),
  plus de deux fois par page, avec du texte long ou sur plusieurs lignes.

## Intégration

```html
<link rel="stylesheet" href="marquee.css">
<script src="marquee.js" defer></script> <!-- facultatif -->

<div class="bq-marquee" data-bq-marquee>
  <ul class="bq-marquee__piste">
    <li>Bar de ligne</li><li>Asperges des Landes</li><li>Agneau de lait</li>
  </ul>
  <ul class="bq-marquee__piste" aria-hidden="true">
    <li>Bar de ligne</li><li>Asperges des Landes</li><li>Agneau de lait</li>
  </ul>
</div>
```

Sans le script, la seconde piste (copie exacte, `aria-hidden="true"`) doit être dans le HTML et la
vitesse se règle par `--bq-marquee-duree`. Avec le script, une seule piste suffit. Si la copie
contient des liens et que vous n'utilisez pas le script, leur mettre `tabindex="-1"`.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-marquee-duree` | `40s` | durée d'un tour (sans script ; le script la calcule) |
| `--bq-marquee-ecart` | `var(--e-6)` = 40px | espace entre les éléments et entre les deux pistes |
| `--bq-marquee-fondu` | `0px` | largeur du fondu sur les bords gauche et droit |
| `data-bq-marquee-sens` | `gauche` | `droite` pour inverser |
| `data-bq-marquee-survol` | pause | `continue` pour ne pas s'arrêter au survol |
| `data-bq-marquee-vitesse` (script) | `60` | vitesse en px/s, indépendante de la longueur |
| `data-bq-marquee-scroll` (script) | absent, `0.6` si présent sans valeur | px de bandeau par px de scroll |
| `data-bq-marquee-bouton="id"` (script) | absent | sur un `<button>` : met en pause le bandeau qui porte cet `id` |
| `BQ.marquee.init(el, { vitesse, scroll })` | `60`, absent | mêmes réglages en options |

## Variantes

- Sens inverse : `data-bq-marquee-sens="droite"`. Deux bandeaux superposés en sens opposés font un
  bon séparateur.
- Bords fondus : `style="--bq-marquee-fondu: 80px"` (masque, fonctionne sur tous les fonds).
- Lié au scroll : `data-bq-marquee-scroll="0.8"` et une vitesse de base faible
  (`data-bq-marquee-vitesse="30"`, ou `0` pour un bandeau immobile tant qu'on ne défile pas).

## Accessibilité et mouvement réduit

La copie est `aria-hidden` et ses liens sortent de la tabulation : un lecteur d'écran ne lit le
contenu qu'une fois. Le bandeau s'arrête au focus clavier et au survol. Un mouvement automatique de
plus de cinq secondes doit pouvoir être arrêté (WCAG 2.2.2) : si le bandeau porte de l'information,
ajouter le bouton `data-bq-marquee-bouton`. Avec `prefers-reduced-motion: reduce`, le bandeau est
immobile, la copie est masquée et le contenu passe à la ligne.

## Performance

En mode CSS, une seule animation `transform` par piste, gérée par le compositeur, zéro JS par
image. Le script ne mesure la piste qu'au chargement et à ses changements de taille
(ResizeObserver). En variante scroll, la boucle `requestAnimationFrame` ne tourne que si le bandeau
est à l'écran (IntersectionObserver), l'onglet visible et le bandeau non en pause ; elle lit la
position de défilement sans écouter `scroll`.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Marquee({ elements, vitesse = 60 }) {
  const ref = useRef(null);
  useEffect(() => {
    const m = window.BQ.marquee.init(ref.current);
    return () => m.destroy();
  }, [elements]);
  return (
    <div ref={ref} className="bq-marquee" data-bq-marquee data-bq-marquee-vitesse={vitesse}>
      <ul className="bq-marquee__piste">
        {elements.map((e) => <li key={e}>{e}</li>)}
      </ul>
    </div>
  );
}
```

`destroy()` retire la copie créée par le script, ce qui évite les doublons au remontage. Sans le
script, rendre deux fois la liste dans le JSX, la seconde avec `aria-hidden="true"`.
