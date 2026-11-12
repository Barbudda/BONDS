# Lecture progressive

## Ce que ça fait

Le texte s'allume caractère par caractère, d'une opacité de 0,2 à 1, à mesure que le paragraphe
traverse l'écran. Chaque caractère est posé deux fois, un fantôme pâle qui réserve la place et un
caractère vif par-dessus : rien ne bouge, seule une opacité change.

## Quand s'en servir / quand l'éviter

- Oui : le paragraphe « à propos », une profession de foi, deux à cinq lignes en grand corps.
- Non : un long article (découper chaque caractère alourdit la page) ; un texte avec des liens ;
  plusieurs paragraphes à la suite.

## Intégration

```html
<link rel="stylesheet" href="lecture-progressive.css">
<script src="lecture-progressive.js" defer></script>

<p data-bq-lecture>Nous entretenons les voiliers de la baie depuis l'ancien hangar à sel…</p>
```

La lecture commence quand le haut du paragraphe atteint 80 % de la hauteur de l'écran et se termine
quand son bas atteint 20 %. Le caractère `i` sur `n` s'allume sur la plage `[i/n, (i+1)/n]`.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-lecture` | caractère | `mot` : allume mot par mot (plus léger, plus posé) |
| `data-bq-lecture-debut` | `0.8` | hauteur d'écran où le haut du texte lance la lecture |
| `data-bq-lecture-fin` | `0.2` | hauteur d'écran où le bas du texte la termine |
| `--bq-lecture-eteint` | `0.2` | opacité du texte pas encore lu |
| `--bq-lecture-couleur` | `inherit` | couleur du texte allumé |
| `data-bq-pilote="externe"` | absent | attend `progres(p)` |

`BQ.lecture.init(racine, { par, debut, fin, pilote })` renvoie `{ destroy, progres(p) }`.

## Variantes

- `data-bq-lecture="mot"` avec `--bq-lecture-couleur` : le texte lu prend une autre teinte que le
  texte à venir.
- Lecture resserrée au milieu de l'écran : `data-bq-lecture-debut="0.75" data-bq-lecture-fin="0.35"`.
- Dans une scène épinglée : `data-bq-scene="0.75 0.96" data-bq-scene-piece data-bq-scene-garde`
  (`garde` laisse le texte éteint visible avant le début de la plage).

## Accessibilité et mouvement réduit

Le texte d'origine reste dans un calque réservé aux lecteurs d'écran ; la copie découpée est
`aria-hidden`. Avec `prefers-reduced-motion: reduce`, ou sans JS, le texte n'est pas découpé et
reste entièrement allumé. Le texte éteint (opacité 0,2) n'est pas lisible à lui seul : c'est
voulu, il s'allume avant d'atteindre le milieu de l'écran, mais ne jamais y mettre une information
que l'on doit pouvoir lire sans défiler.

## Performance

Seuls les caractères situés entre l'ancienne et la nouvelle position sont réécrits, et seule leur
opacité. La boucle rAF s'arrête hors écran et onglet caché. Deux éléments par caractère : au-delà
de 400 caractères, passer en `data-bq-lecture="mot"`.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Lecture({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const l = window.BQ.lecture.init(ref.current);
    return () => l.destroy();
  }, []);
  return <p ref={ref} data-bq-lecture>{children}</p>;
}
```

La pièce réécrit le contenu de l'élément : lui donner un texte stable entre deux rendus.
