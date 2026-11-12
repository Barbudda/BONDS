# Flottants

## Ce que ça fait

Des objets détourés flottent doucement à leur place, puis passent devant la caméra quand la
progression avance : ils s'écartent, grossissent et se floutent selon leur profondeur. Chaque objet
peut être découpé dans une planche de sprites.

## Quand s'en servir / quand l'éviter

- Oui : autour du titre d'un hero (feuilles de thé, galets, ailerons, pièces détachées), avec des
  PNG ou WebP transparents du projet.
- Non : plus de six ou sept objets (le flou coûte) ; par-dessus du texte à lire ; avec des photos
  non détourées, sauf en variante `--photo`.

## Intégration

```html
<link rel="stylesheet" href="flottants.css">
<script src="flottants.js" defer></script>

<header style="position: relative; overflow: hidden">
  <div class="bq-flottants" data-bq-flottants aria-hidden="true">
    <div class="bq-flottants__objet" style="left: 6%; top: 14%; width: 16vw"
         data-bq-flottant-dir="-1 -0.4" data-bq-flottant-profondeur="1.2">
      <div class="bq-flottants__bob"><img src="galet.png" width="600" height="480" alt=""></div>
    </div>
    <!-- découpé dans une planche : x y largeur hauteur, en pixels de la planche -->
    <div class="bq-flottants__objet" style="right: 8%; bottom: 10%; width: 20vw"
         data-bq-sprite="400 0 400 400" data-bq-flottant-dir="1 0.4">
      <div class="bq-flottants__bob"><img src="planche.png" alt=""></div>
    </div>
  </div>
  <h1>…</h1>
</header>
```

La racine couvre son parent (`position: absolute; inset: 0`) : le parent doit être positionné. La
place et la largeur de chaque objet se donnent en `style`. Seule, la pièce prend pour progression
la part de sa racine déjà sortie par le haut de l'écran.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-flottant-dir="x y"` | `-1` ou `1`, `-0.3` | direction de fuite (-1 gauche ou haut, 1 droite ou bas) |
| `data-bq-flottant-profondeur` | `1` | proximité : plus c'est grand, plus l'objet grossit et se floute |
| `data-bq-flottant-duree` | `7` | durée d'un demi-cycle de flottement, en secondes |
| `data-bq-flottant-delai` | décalé par objet | départ du flottement, en secondes |
| `data-bq-flottant-plage="de a"` | `0 1` | part de la progression sur laquelle cet objet part |
| `data-bq-sprite="x y l h"` | aucun | case de l'objet dans la planche |
| `data-bq-flottants-planche="L H"` | taille réelle de l'image | taille de la planche en pixels |
| `data-bq-flottants-course` | `0.8` | seule : part de la hauteur à défiler pour aller de 0 à 1 |
| `--bq-flottants-fuite-x` / `-y` | `70vw` / `60vh` | distance de fuite |
| `--bq-flottants-grossissement` | `1.6` | agrandissement en fin de course |
| `--bq-flottants-flou` | `5px` | flou en fin de course |
| `--bq-flottants-pointeur-x` / `-y` | `-24vw` / `-16vh` | suivi du pointeur, multiplié par `--bq-sx` (de -0,5 à 0,5) |
| `--bq-flottants-z` | `auto` | empilement du plan |
| `data-bq-pilote="externe"` | absent | attend `progres(p)` |

`BQ.flottants.init(racine, { pilote, course, planche })` renvoie `{ destroy, progres(p) }`.

## Variantes

- Deux plans : une racine avant le titre (`--bq-flottants-z: 0`, profondeurs 0,5) et une après
  (`--bq-flottants-z: 2`, profondeurs 1 à 1,4) : le titre se retrouve entre les deux.
- `bq-flottants__objet--photo` : une vraie photo non détourée, recadrée en `cover`, coins arrondis
  et ombre, ratio par `--bq-flottant-ratio`.
- Dans une scène épinglée : `data-bq-scene="0.02 0.2" data-bq-scene-piece data-bq-scene-garde`. Le
  pointeur lissé de la scène arrive par `--bq-sx` / `--bq-sy`. Sans scène, pas de suivi du pointeur.

## Accessibilité et mouvement réduit

Avec `prefers-reduced-motion: reduce`, les objets restent à leur place, nets et immobiles. Ce sont
des décors : `aria-hidden="true"` sur la racine et `alt=""`, sauf en variante photo où l'image a un
vrai texte alternatif. La racine ne capte pas les clics.

## Performance

Le script n'écrit qu'une variable par objet ; le déplacement est en CSS (`transform`, `filter`). Le
flottement est une animation CSS mise en pause hors écran et onglet caché. Un objet sorti du champ
passe en `visibility: hidden`. Le flou reste léger (5 px par défaut) : le baisser sur mobile.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Flottants({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const f = window.BQ.flottants.init(ref.current);
    return () => f.destroy();
  }, []);
  return <div ref={ref} className="bq-flottants" data-bq-flottants aria-hidden="true">{children}</div>;
}
```

`planche-demo.svg` n'est là que pour la démo : la remplacer par les visuels détourés du projet.
