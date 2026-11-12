# Mots nets

## Ce que ça fait

Découpe un texte en mots et les fait sortir du flou selon une progression. Deux modes : `net`
(chaque mot monte en devenant net, avec une sortie facultative) et `ecrit` (le paragraphe s'écrit
mot par mot, de pâle et flou à net).

## Quand s'en servir / quand l'éviter

- Oui : une phrase forte (`net`, jusqu'à une quinzaine de mots), un paragraphe court posé sur une
  image (`ecrit`).
- Non : un texte long (préférer `lecture-progressive`) ; un texte qui contient des liens (ils ne
  sont plus atteignables au clavier dans la copie animée) ; plusieurs blocs par écran.

## Intégration

```html
<link rel="stylesheet" href="mots-nets.css">
<script src="mots-nets.js" defer></script>

<h2 data-bq-mots-nets="net">Le thé se choisit comme un vin, <em>par le jardin</em> et par la saison.</h2>
<p data-bq-mots-nets="ecrit">Nous goûtons chaque récolte avant de l'acheter…</p>
```

Seule, la pièce suit sa propre traversée de l'écran : 0 quand le centre du texte est à 90 % de la
hauteur de l'écran, 1 quand il arrive à 50 %. Les balises en ligne (`em`, `strong`) sont gardées.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-mots-nets` | `net` | `net` ou `ecrit` |
| `data-bq-mots-nets-sortie` | absent | seule : les mots repartent vers le haut quand le texte quitte l'écran |
| `data-bq-mots-nets-decalage` | `0.08` | `net` : retard d'un mot sur le précédent |
| `data-bq-mots-nets-gain` | `1.6` (`net`), `2.2` (`ecrit`) | vitesse d'arrivée ; s'allonge seul au-delà de 8 mots |
| `data-bq-mots-nets-etalement` | `1.2` | `ecrit` : étalement de l'écriture sur le paragraphe |
| `data-bq-mots-nets-montee` | `30` | `net` : montée à l'entrée, en px |
| `data-bq-mots-nets-envol` | `60` | `net` : montée à la sortie, en px |
| `data-bq-mots-nets-flou` | `12` (`net`), `6` (`ecrit`) | flou de départ, en px |
| `data-bq-mots-nets-flou-sortie` | `14` (`net`), `10` (`ecrit`) | flou de sortie, en px |
| `data-bq-mots-nets-pale` | `0.15` | `ecrit` : opacité d'un mot pas encore écrit |
| `data-bq-mots-nets-debut`, `-fin` | `0.9`, `0.5` | seule : position du centre du texte au début et à la fin |
| `--bq-mots-nets-halo` | `none` | `text-shadow` pour lire sur une photo, ex. `0 0 24px rgb(255 255 255 / .8)` |
| `data-bq-pilote="externe"` | absent | attend `progres(p, sortie)` |

`BQ.motsNets.init(racine, { mode, pilote, sortie, decalage, gain, montee, flou, debut, fin })`
renvoie `{ destroy, progres(p, sortie) }`. Chaque option a son attribut.

## Variantes

- Dans une scène épinglée : `data-bq-scene="0.16 0.27" data-bq-scene-sortie="0.34 0.42" data-bq-scene-piece`.
  La scène passe l'entrée et la sortie au pilote ; la pièce coupe son propre déclencheur.
- Pilotée par le code du site : `data-bq-pilote="externe"`, puis `el.bqPilote.progres(p)`. Tant que
  personne ne l'appelle, le texte reste à l'état 0.

## Accessibilité et mouvement réduit

Le texte d'origine reste dans un calque réservé aux lecteurs d'écran ; les mots animés sont une
copie `aria-hidden`. Avec `prefers-reduced-motion: reduce`, ou sans JS, le texte n'est pas découpé
et s'affiche tel quel. En mode `ecrit`, vérifier le contraste du texte net sur son fond (le halo
aide sur une photo).

## Performance

Le script écrit `transform`, `opacity` et `filter` sur les seuls mots dont la valeur change, et
retire le flou dès qu'il est nul. Seule, sa boucle rAF s'arrête hors écran et onglet caché. Le flou
par mot coûte : rester sous une soixantaine de mots.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function MotsNets({ mode = "net", children }) {
  const ref = useRef(null);
  useEffect(() => {
    const m = window.BQ.motsNets.init(ref.current);
    return () => m.destroy();
  }, []);
  return <p ref={ref} data-bq-mots-nets={mode}>{children}</p>;
}
```

La pièce réécrit le contenu de l'élément : lui donner un texte qui ne change pas entre deux rendus
(ou changer sa `key` quand il change).
