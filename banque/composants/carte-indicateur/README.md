# Carte indicateur

## Ce que ça fait

Une carte qui présente un chiffre : titre, note, grand nombre qui compte jusqu'à sa valeur
(format fr-FR, décimales, unité), étiquette d'écart, petit graphique en ligne qui se dessine et
pied de légende. Le vrai nombre est écrit dans le HTML : sans JS, la carte l'affiche tel quel.

## Quand s'en servir / quand l'éviter

- Oui : un chiffre réel du client (planches livrées, véhicules traités, température de l'eau
  relevée), posé dans une section ou sur une photo, seul ou piloté par une scène.
- Non : un chiffre inventé ou non vérifié (jamais en production) ; cinq cartes en rang (préférer
  une ou deux, bien choisies).

## Intégration

```html
<link rel="stylesheet" href="carte-indicateur.css">
<script src="carte-indicateur.js" defer></script>

<article class="bq-indicateur" data-bq-indicateur data-bq-indicateur-valeurs="4 7 9 18">
  <header class="bq-indicateur__tete">
    <p class="bq-indicateur__titre">Planches livrées</p>
    <p class="bq-indicateur__note">Atelier, saison en cours</p>
  </header>
  <p class="bq-indicateur__chiffre"><span class="bq-indicateur__nombre">38</span><span class="bq-indicateur__unite">planches</span></p>
  <p class="bq-indicateur__ecart">9 de plus que l'an passé</p>
  <p class="bq-indicateur__pied" aria-hidden="true"><span>T1</span><span>T2</span><span>T3</span><span>T4</span></p>
</article>
```

Le graphique est créé par le script à partir de `data-bq-indicateur-valeurs` (liste de valeurs,
virgule décimale acceptée) ou de `data-bq-indicateur-points="0,60 30,55 …"` (coordonnées dans un
repère 220 x 70). Pour qu'il existe aussi sans JS, l'écrire dans le HTML :

```html
<svg class="bq-indicateur__graphe" viewBox="0 0 220 70" aria-hidden="true" focusable="false">
  <polygon class="bq-indicateur__aire" points="0,44 110,30 220,18 220,70 0,70"/>
  <polyline class="bq-indicateur__ligne" points="0,44 110,30 220,18"/>
  <circle class="bq-indicateur__fin" cx="220" cy="18" r="3"/>
</svg>
```

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-indicateur-valeurs` | aucun | valeurs du graphique |
| `data-bq-indicateur-points` | aucun | points du graphique (repère 220 x 70) |
| `data-bq-indicateur-valeur` (sur le nombre) | lu dans le texte | valeur d'arrivée si le texte ne suffit pas |
| `data-bq-indicateur-decimales` (sur le nombre) | lues dans le texte | décimales pendant le comptage |
| `data-bq-indicateur-depuis` (sur le nombre) | `0` | valeur de départ |
| `data-bq-indicateur-locale` | `fr-FR` | format des nombres |
| `data-bq-indicateur-duree` | `1800` | durée (ms) de l'entrée seule |
| `data-bq-indicateur-entree` / `-compte` / `-trace` | `0 0.6` / `0.1 0.85` / `0.15 1` | fenêtres de la progression pour l'entrée de la carte, le comptage et le tracé |
| `data-bq-pilote="externe"` | seule | coupe le déclenchement à l'écran ; `el.bqPilote.progres(p)` pilote |
| `--bq-indicateur-largeur` | `320px` | largeur max |
| `--bq-indicateur-taille` | `clamp(2.6rem, …, 3.6rem)` | taille du grand nombre |
| `--bq-indicateur-montee` | `60px` | montée à l'entrée |
| `--bq-indicateur-voile` | `0.74` (sombre) / `0.9` (clair) | opacité du fond sur photo |
| `--bq-indicateur-z` | `auto` | empilement |

Dans une scène (`motion/scene-epinglee`), la carte lit `--bq-sx` / `--bq-sy` : légère inclinaison
(8°) et décalage au pointeur, sans rien régler.

## Variantes

- Défaut : surface, bordure fine, ombre douce.
- `bq-indicateur--pleine` : fond de page et filet intérieur, pour une section sans photo.
- `bq-indicateur--photo` : voile sombre uni sur photo, texte clair. Pas de flou.
- `bq-indicateur--photo-clair` : voile clair uni, texte sombre, pour une photo sombre et chargée.

Contraste vérifié au pire cas (calcul sRGB) : voile sombre sur photo blanche, texte 7,3:1 et
notes 5,3:1 ; voile clair sur photo noire, texte 12,2:1 et notes 7,1:1.

## Accessibilité et mouvement réduit

Le nombre animé est `aria-hidden` ; le texte exact du HTML reste à côté pour les lecteurs
d'écran, et revient tel quel à la fin du comptage. Le graphique est décoratif (`aria-hidden`) :
l'écart est dit en toutes lettres. En mouvement réduit : carte, nombre et courbe dans leur état
final, aucune animation.

## Performance

Un IntersectionObserver déclenche une animation rAF de 1,8 s, une fois. Le tracé utilise
`pathLength="1"` (aucune mesure de longueur), l'entrée n'anime que `opacity` et `transform`.
La largeur finale du nombre est réservée : l'unité ne bouge pas pendant le comptage.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Indicateur({ valeur, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const r = window.BQ.indicateur.init(ref.current);
    return () => r.destroy();
  }, [valeur]);
  return <article ref={ref} className="bq-indicateur" data-bq-indicateur>{children}</article>;
}
```
