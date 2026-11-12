# Reflet qui balaie

## Ce que ça fait

Une bande de lumière en `soft-light` traverse un bloc (photo, carte, scène) en 1,5 s, à la
demande : au survol, à l'entrée à l'écran, sur un évènement de la page ou par le code. Elle
réveille une surface brillante sans rien ajouter de permanent.

## Quand s'en servir / quand l'éviter

- Oui : un capot traité, une planche vernie, un verre, une carte de prix au moment où on réserve ;
  pour accompagner un évènement (`bq:points:actif`, ajout au panier).
- Non : sur tout ce qui se survole (fatigue, effet gadget) ; en boucle rapide.

## Intégration

```html
<link rel="stylesheet" href="reflet-balayage.css">
<script src="reflet-balayage.js" defer></script>

<figure class="cadre" data-bq-reflet>
  <img src="capot-1280.jpg" width="1200" height="1500" alt="Capot noir après la céramique" loading="lazy" decoding="async">
</figure>

<!-- Rejoué par un évènement émis ailleurs -->
<article data-bq-reflet="manuel" data-bq-reflet-evenement="bq:panier:ajout" data-bq-reflet-source="document">…</article>

<script>
  // Par le code
  BQ.reflet.jouer(document.querySelector(".ma-carte"));
</script>
```

Le reflet se pose sur un conteneur (pas sur l'`<img>` elle-même, qui ne peut pas recevoir
d'enfant) ; le script lui ajoute `position: relative`, `overflow: hidden` et `isolation: isolate`.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-reflet` | `survol` | `survol` (souris ou focus clavier), `entree` (une fois à l'écran), `manuel` |
| `data-bq-reflet-evenement` | aucun | nom d'évènement qui rejoue le reflet |
| `data-bq-reflet-source` | l'élément | où écouter l'évènement : `document`, `window` ou un sélecteur |
| `data-bq-reflet-intervalle` | aucun | rejoue toutes les N ms tant que l'élément est à l'écran |
| `--bq-reflet-duree` | `1.5s` | durée d'un passage |
| `--bq-reflet-courbe` | `cubic-bezier(0.65, 0, 0.35, 1)` | courbe du passage |
| `--bq-reflet-largeur` | `45%` | largeur de la bande |
| `--bq-reflet-angle` | `100deg` | angle du dégradé |
| `--bq-reflet-intensite` | `1` | intensité du blanc au cœur de la bande |
| `--bq-reflet-fusion` | `soft-light` | mode de fusion (`overlay` pour plus franc) |
| `--bq-reflet-z` | `3` | empilement de la bande |
| `data-bq-pilote="externe"` | seule | coupe les déclencheurs ; `el.bqPilote.progres(p)` place la bande |

API : `BQ.reflet.jouer(el)` renvoie une promesse résolue à la fin du passage ; évènement
`bq:reflet:fin` sur l'élément. Si l'élément porte déjà le pilote d'une autre pièce
(`el.bqPilote`), le reflet ne le remplace pas.

## Variantes

- Survol d'une carte produit, entrée à l'écran d'un hero, rappel périodique dans une scène HUD
  (`data-bq-reflet-intervalle="8000"`).
- Bande plus fine et plus franche : `--bq-reflet-largeur: 25%; --bq-reflet-fusion: overlay`.

## Accessibilité et mouvement réduit

La bande est décorative (`aria-hidden`, `pointer-events: none`) et ne cache aucun contenu. En
mouvement réduit, elle n'est pas affichée et `jouer()` ne fait rien. Sans JS, rien ne change.

## Performance

Une animation Web Animations API sur `transform` et `opacity`, jouée seulement à la demande ;
la largeur est mesurée une fois par passage. Aucune boucle permanente ; l'intervalle facultatif
s'arrête hors écran et onglet caché.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Reflet({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const r = window.BQ.reflet.init(ref.current);
    return () => r.destroy();
  }, []);
  return <div ref={ref} data-bq-reflet>{children}</div>;
}
```
