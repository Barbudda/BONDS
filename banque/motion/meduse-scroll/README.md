# Méduse au scroll

## Ce que ça fait

Un objet détouré descend le long d'une section épinglée, au rythme du scroll. Il pulse comme une
méduse (il s'étire pendant qu'il se resserre), ondule de gauche à droite et laisse une traîne de
particules lumineuses.

## Quand s'en servir / quand l'éviter

- Oui : un objet qui accompagne un récit vertical (méduse, plume, graine, lanterne, goutte), sur
  un fond sombre ou profond qui laisse voir la lueur.
- Non : un produit qui doit rester lisible et immobile ; un fond clair et chargé (la traîne ne se
  voit plus) ; un objet lourd ou anguleux, que la pulsation rend mou.

## Intégration

```html
<link rel="stylesheet" href="meduse-scroll.css">
<script src="meduse-scroll.js" defer></script>

<section class="bq-meduse" data-bq-meduse>
  <div class="bq-meduse__cadre">
    <img class="bq-meduse__objet" src="meduse.png" width="900" height="1350" alt="Ce que l'objet est">
    <div class="bq-meduse__contenu">…texte posé dans la scène…</div>
  </div>
</section>
```

L'objet est une vraie balise `img` : PNG transparent, WebP ou SVG. Seule, la section prend
`--bq-meduse-hauteur` de haut et son cadre reste collé à l'écran ; l'objet va de
`data-bq-meduse-depart` à `data-bq-meduse-arrivee` (positions de son centre, en pourcentage du
cadre). La descente suit la progression ; la pulsation et la traîne vivent dans le temps, donc
l'objet continue de battre quand le scroll s'arrête, et bat un peu plus vite quand on défile.

La démo prend `media/objets-surreels/meduse-verre.png` quand il existe, sinon `meduse.svg`, une
méduse dessinée pour la pièce et rangée dans son dossier. Dans un projet : l'image du projet.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-meduse-depart="50% 14%"` | `50% 14%` | position du centre de l'objet au début |
| `data-bq-meduse-arrivee="50% 82%"` | `50% 82%` | position à la fin ; au-delà de 100 % l'objet sort du cadre |
| `data-bq-meduse-ondulation` | `0.06` | amplitude du va-et-vient, en part de la largeur du cadre |
| `data-bq-meduse-vagues` | `2` | nombre d'allers-retours sur la descente |
| `data-bq-meduse-pulsation` | `0.07` | amplitude de la pulsation (étirement, resserrement) |
| `data-bq-meduse-rythme` | `0.42` | battements par seconde au repos |
| `data-bq-meduse-inclinaison` | `7` | penchement dans le sens du déplacement, en degrés |
| `data-bq-meduse-particules` | `1` | densité de la traîne ; `0` : aucune particule |
| `data-bq-meduse-lissage` | `0.86` | inertie de la descente (0 = collée au scroll) |
| `--bq-meduse-taille` | `clamp(140px, 24vw, 340px)` | largeur de l'objet |
| `--bq-meduse-lueur` | `--c-accent` | couleur des particules et du halo |
| `--bq-meduse-halo` | `drop-shadow(...)` | halo de l'objet ; `none` pour l'enlever |
| `--bq-meduse-hauteur` | `300vh` | hauteur de la section quand la pièce marche seule |
| `--bq-meduse-hauteur-statique` | `80vh` | hauteur du cadre sans JS et en mouvement réduit |
| `--bq-meduse-z` | `1` | empilement de l'objet et de sa traîne |
| `data-bq-pilote="externe"` | absent | remplit son parent et attend `progres(p)` |

`BQ.meduse.init(racine, { pilote, depart, arrivee, ondulation, vagues, pulsation, rythme,
inclinaison, particules, lissage })` renvoie `{ destroy, progres(p), etat() }`.

## Variantes

- Dans une scène épinglée : `data-bq-scene="0.1 0.9" data-bq-scene-piece data-bq-scene-garde` sur
  la racine. Elle devient un calque qui remplit la scène et ne capte aucun clic.
- Traversée complète : `data-bq-meduse-depart="50% -25%" data-bq-meduse-arrivee="50% 125%"`.
- Objet qui monte (bulle, lanterne) : inverser départ et arrivée.

## Accessibilité et mouvement réduit

Avec `prefers-reduced-motion: reduce`, ou sans JS : aucun épinglage, l'objet posé au milieu de son
cadre, le texte par-dessus, pas de particules. Le canvas de la traîne est décoratif
(`aria-hidden`). Si l'objet est purement décoratif, lui donner `alt=""`. Le texte posé dans la
scène doit tenir 4,5:1 sur le fond choisi.

## Performance

Une seule propriété animée sur l'objet (`transform`), 240 particules au plus, dessinées avec une
pastille pré-rendue. Canvas limité à 1,5 fois la densité de l'écran. La boucle s'arrête hors écran
et onglet caché. Le halo est un `drop-shadow` : sur un objet très grand ou un mobile modeste,
passer `--bq-meduse-halo: none`.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Meduse({ src, alt, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const m = window.BQ.meduse.init(ref.current);
    return () => m.destroy();
  }, [src]);
  return (
    <section ref={ref} className="bq-meduse" data-bq-meduse>
      <div className="bq-meduse__cadre">
        <img className="bq-meduse__objet" src={src} alt={alt} width={900} height={1350} />
        <div className="bq-meduse__contenu">{children}</div>
      </div>
    </section>
  );
}
```

## Limites

- La pulsation déforme l'image entière : pas de tentacules articulés. Un objet très détaillé
  supporte mal plus de `0.1` de pulsation.
- Les particules sont additives : sur un fond clair elles se réduisent à des points pâles.
- Un seul objet par instance ; pour un banc, poser plusieurs instances pilotées dans une scène.
