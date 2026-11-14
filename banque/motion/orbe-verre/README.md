# Orbe de verre

## Ce que ça fait

Une bille de verre posée sur une image : elle réfracte et grossit ce qu'il y a derrière, avec un
reflet, un bord clair et un léger chromatisme. Elle suit doucement le pointeur, ou va d'un point à
un autre avec `progres(p)`.

## Quand s'en servir / quand l'éviter

- Oui : une grande image dont on veut faire explorer le détail (carte, matière, paysage, planche) ;
  un objet de scène dans une section épinglée.
- Non : sur du texte à lire (la bille le cache) ; plusieurs billes par écran ; une image sans
  détail, où la loupe ne montre rien.

## Intégration

```html
<link rel="stylesheet" href="orbe-verre.css">
<script src="orbe-verre.js" defer></script>

<figure class="bq-orbe" data-bq-orbe>
  <img src="carte-1600.jpg" width="2400" height="1350" alt="Ce que l'image montre" decoding="async">
  <!-- facultatif : du texte posé sur l'image, au-dessus de la bille -->
  <div class="bq-orbe__contenu">…</div>
</figure>
```

L'image de fond est l'enfant `img` (ou `picture`). À défaut, `data-bq-orbe-image="fond.jpg"` en
crée une. Sans image du tout, la pièce pose la bille CSS par-dessus ce que contient le cadre
(`backdrop-filter`).

Seul le carré de la bille est dessiné en WebGL (un petit canvas déplacé par `transform`) : l'image
de fond reste une vraie balise nette, et le coût ne dépend pas de la taille du cadre.

Mouvement :

- seule, à la souris : la bille suit le pointeur dans le cadre et revient à `data-bq-orbe-position`
  quand il sort ;
- pilotée (`data-bq-pilote="externe"`, ou enfant `data-bq-scene-piece` d'une scène) : elle va de
  `data-bq-orbe-depart` à `data-bq-orbe-arrivee` selon `progres(p)` ;
- seule, au tactile : le même trajet, suivi sur la traversée de l'écran.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-orbe-rayon` | `0.24` | rayon, en part du petit côté du cadre |
| `data-bq-orbe-grossi` | `1.7` | grossissement au centre de la bille |
| `data-bq-orbe-indice` | `1.5` | indice de réfraction (forme de la déformation) |
| `data-bq-orbe-chroma` | `0.03` | écart d'indice entre rouge et bleu ; `0` : aucun chromatisme |
| `data-bq-orbe-reflet` | `1` | intensité du reflet |
| `data-bq-orbe-ombre` | `1` | ombre portée sous la bille |
| `data-bq-orbe-suivi` | `0.08` | vitesse de rattrapage du pointeur (0 à 1) |
| `data-bq-orbe-flottement` | `1` | léger flottement permanent ; `0` pour une bille posée |
| `data-bq-orbe-position="66% 40%"` | `50% 50%` | position de repos |
| `data-bq-orbe-depart`, `-arrivee` | `22% 30%`, `76% 66%` | trajet piloté |
| `data-bq-orbe-mode` | `auto` | `pointeur` ou `trajet` pour forcer |
| `data-bq-orbe-rendu` | `auto` | `css` force le repli |
| `data-bq-orbe-image` | absent | image de fond quand il n'y a pas d'enfant `img` |
| `data-bq-orbe-dpr` | `2` | densité d'écran maximale du canvas |
| `--bq-orbe-ratio` | `16 / 9` | ratio du cadre |
| `--bq-orbe-voile` | `0` | voile sous le texte posé sur l'image |
| `--bq-orbe-z` | `1` | empilement de la bille |
| `data-bq-point="30% 60%"` | `50% 50%` | point d'intérêt du recadrage |

`BQ.orbe.init(racine, { pilote, rayon, grossi, indice, chroma, reflet, ombre, suivi, flottement,
position, depart, arrivee, mode, rendu, image, dpr })` renvoie `{ destroy, progres(p), etat() }`.

## Variantes

- Dans une scène épinglée : `data-bq-scene="0.1 0.9" data-bq-scene-piece` sur la racine.
- Loupe nette : `data-bq-orbe-chroma="0" data-bq-orbe-grossi="2.4"`.
- Bille sur du contenu vivant (pas d'image) : la racine sans `img`, repli CSS d'office.

## Accessibilité et mouvement réduit

Avec `prefers-reduced-motion: reduce` : la bille est dessinée une fois, à sa position de repos, et
ne bouge plus. Sans JS : l'image seule. Le canvas et la bille sont décoratifs (`aria-hidden`), la
copie de l'image dans le repli a un `alt` vide. Aucune information ne doit dépendre de la loupe.
Texte posé sur l'image : régler `--bq-orbe-voile` pour tenir 4,5:1.

## Performance

Un fragment shader sur un carré de 2,7 fois le rayon, trois lectures de texture par pixel. Rien
n'est redessiné quand la bille ne bouge pas (`data-bq-orbe-flottement="0"`). La boucle s'arrête
hors écran et onglet caché. L'image passe par un canvas réduit à 2048 px avant de devenir une
texture. Mesure indicative (poste de bureau, Chromium, écran 144 Hz) : 144 images par seconde
pointeur en mouvement, pire image à 8 ms. Non mesuré sur un vrai téléphone.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Orbe({ src, alt }) {
  const ref = useRef(null);
  useEffect(() => {
    const o = window.BQ.orbe.init(ref.current);
    return () => o.destroy();
  }, [src]);
  return (
    <figure ref={ref} className="bq-orbe" data-bq-orbe>
      <img src={src} alt={alt} width={2400} height={1350} decoding="async" />
    </figure>
  );
}
```

## Limites

- WebGL a besoin de lire l'image : une image d'une autre origine sans CORS, ou une page ouverte en
  `file://`, passe au repli CSS (loupe sans réfraction ni chromatisme).
- La bille ne réfracte que l'image de fond, pas le texte ni les autres calques posés dessus.
- Pas de vidéo comme fond dans cette version.
- Le repli utilise `backdrop-filter` : sur un navigateur qui ne le connaît pas, il reste le
  cercle et ses dégradés.

## La démo

En `file://`, `demo.html` redessine le visuel du socle dans un canvas et le donne aux images en
data-URI, pour montrer le shader malgré l'interdit de lecture. Cette colle ne fait pas partie de
la pièce.
