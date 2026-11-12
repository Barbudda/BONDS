# Scène épinglée

## Ce que ça fait

Une section haute dont la scène reste collée à l'écran pendant qu'on défile : elle produit une
progression lissée (0 à 1) et la position lissée du pointeur. C'est l'horloge commune de la
banque : elle n'anime rien elle-même, elle distribue ces valeurs à ses enfants (variables CSS) et
aux pièces pilotables (`el.bqPilote.progres`).

## Quand s'en servir / quand l'éviter

- Oui : une histoire en plusieurs temps (hero, phrase, détail, liste) sur une même image ; pour
  faire jouer ensemble plusieurs pièces de la banque (`flottants`, `mots-nets`, `brume`,
  `video-scrub`, `lecture-progressive`).
- Non : pour une simple entrée au scroll (`reveal-au-scroll` suffit) ; plus d'une ou deux scènes
  par page (le défilement devient long) ; pour du contenu qu'on doit pouvoir parcourir vite
  (tarifs, horaires, formulaire).

## Intégration

```html
<link rel="stylesheet" href="scene-epinglee.css">
<script src="scene-epinglee.js" defer></script>

<section class="bq-scene" data-bq-scene data-bq-scene-hauteur="640">
  <div class="bq-scene__cadre">
    <!-- visible d'emblée, sort entre 2 % et 12 % -->
    <div class="bq-scene__calque" data-bq-scene-sortie="0.02 0.12" data-bq-scene-effet="monte flou">…</div>
    <!-- entre entre 16 % et 27 %, sort entre 34 % et 42 % -->
    <div class="bq-scene__calque ma-phrase" data-bq-scene="0.16 0.27" data-bq-scene-sortie="0.34 0.42">…</div>
    <!-- une pièce pilotable : la scène appelle son pilote -->
    <h2 data-bq-mots-nets data-bq-scene="0.45 0.55" data-bq-scene-piece>…</h2>
    <div class="bq-scene__barre"></div>
  </div>
</section>
```

Ce que la scène écrit, et que le CSS de la page lit :

| Variable | Où | Valeur |
|---|---|---|
| `--bq-scene-p` | racine | progression lissée, 0 à 1 |
| `--bq-sx`, `--bq-sy` | racine (héritées) | pointeur lissé, -0,5 à 0,5 (0 au tactile) |
| `--bq-k` | enfant `data-bq-scene="de a"` | entrée, 0 à 1 |
| `--bq-sortie` | enfant `data-bq-scene-sortie="de a"` | sortie, 0 à 1 |

```css
/* Tout le CSS de mise en scène s'écrit sous .bq-scene--pret (posée par le script). */
.bq-scene--pret .ma-phrase {
  opacity: calc(var(--bq-k, 1) * (1 - var(--bq-sortie, 0)));
  transform: translate3d(calc(var(--bq-sx, 0) * -14px), calc((1 - var(--bq-k, 1)) * 30px), 0);
}
```

Un enfant qui a une plage d'entrée est mis en `visibility: hidden` tant que `k` vaut 0, et tout
enfant l'est quand sa sortie vaut 1. `data-bq-scene-garde` l'empêche (à mettre sur `flottants`,
visibles avant leur plage). Une pièce marquée `data-bq-scene-piece` reçoit `progres(k, sortie)` ;
les pièces de la banque lisent cet attribut et coupent leur propre déclencheur. L'évènement
`bq:scene` (`detail: { p, sx, sy }`) est émis sur la racine et remonte. `BQ.scene.seg(p, a, b)` et
`BQ.scene.ease(t)` sont exposés pour la colle d'un site.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-scene` (sans valeur) | requis | marque la racine |
| `data-bq-scene-hauteur` | `640` | hauteur de la section en vh (ou `--bq-scene-hauteur` en CSS, pratique dans une media query) |
| `data-bq-scene="de a"` | aucun | plage d'entrée d'un enfant |
| `data-bq-scene-sortie="de a"` | aucun | plage de sortie d'un enfant |
| `data-bq-scene-courbe` | `lineaire` | `ease` : cubique entrée-sortie sur k et sur la sortie |
| `data-bq-scene-piece` | absent | la scène appelle `el.bqPilote.progres(k, sortie)` |
| `data-bq-scene-garde` | absent | l'enfant n'est jamais caché par la scène |
| `data-bq-scene-lissage` | `0.86` | inertie de la progression ; `0` la coupe |
| `data-bq-scene-pointeur` | `0.06` | part rattrapée à chaque image ; `0` coupe le pointeur |
| `data-bq-pilote="externe"` | absent | la scène ne lit plus le scroll, `progres(p)` la conduit |
| `--bq-scene-barre-largeur`, `-bas`, `-couleur`, `-fond` | `120px`, `28px`, accent, gris | barre de progression |
| `--bq-scene-z` | `auto` | empilement d'un calque |

`BQ.scene.init(racine, { hauteur, lissage, pointeur, pilote })` renvoie `{ destroy, progres(p), lire() }`.
La racine porte aussi `el.bqPilote`.

## Variantes

Effets prêts, combinables, sur n'importe quel enfant : `data-bq-scene-effet="fondu monte flou echelle parallaxe"`.
Ils se règlent par `--bq-scene-montee` (30px), `--bq-scene-envol` (60px), `--bq-scene-flou` (12px),
`--bq-scene-flou-sortie` (14px), `--bq-scene-echelle` (-0.08), `--bq-scene-echelle-sortie` (0.12),
`--bq-scene-pointeur-x` / `-y` (-18px / -12px).

- Liste en cascade : une plage par ligne, décalée de 0,025 (`0.76 0.82`, `0.785 0.845`…).
- Scène courte : `data-bq-scene-hauteur="260"` pour un seul temps avant un panneau
  (`composants/sections-superposees`, variante `--sur-scene`).
- `demo-composition.html` montre la scène qui pilote cinq pièces à la fois.

## Accessibilité et mouvement réduit

Avec `prefers-reduced-motion: reduce`, ou sans JS, il n'y a pas d'épinglage : les calques
s'empilent dans l'ordre du document, à l'état final (`--bq-k` 1, `--bq-sortie` 0). Il faut donc
écrire le contenu dans un ordre qui se lit, et réserver le positionnement absolu aux règles sous
`.bq-scene--pret`. Les calques ne captent pas les clics, leurs enfants oui. Un élément caché par la
scène sort aussi de l'ordre de tabulation.

## Performance

Une seule boucle rAF par scène, arrêtée hors écran et onglet caché ; elle n'écrit rien quand ni le
scroll ni le pointeur n'ont bougé. Elle lit un rectangle par image et n'écrit que des variables :
le CSS n'anime que `transform`, `opacity`, `filter`. `--bq-scene-p` et le pointeur sont hérités par
toute la scène : garder un nombre raisonnable d'éléments à l'intérieur.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Scene({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const s = window.BQ.scene.init(ref.current);
    return () => s.destroy();
  }, []);
  return (
    <section ref={ref} className="bq-scene" data-bq-scene data-bq-scene-hauteur="640">
      <div className="bq-scene__cadre">{children}</div>
    </section>
  );
}
```

Initialiser les pièces enfants dans leur propre `useEffect` : la scène retrouve leur pilote dès
qu'il existe, quel que soit l'ordre.
