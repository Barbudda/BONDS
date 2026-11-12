# Cartes empilées

## Ce que ça fait

Des cartes qui viennent se poser les unes sur les autres pendant le scroll : chacune s'arrête un
cran plus bas que la précédente, et celles du dessous rétrécissent légèrement. L'empilement est en
CSS (`position: sticky`), le script n'ajoute que la réduction.

## Quand s'en servir / quand l'éviter

- Oui : trois à six blocs de même nature et de hauteur proche (offres, étapes, prestations).
- Non : des cartes de hauteurs très différentes (elles se décollent à des moments différents en
  fin de pile), des cartes plus hautes que l'écran (le script repasse alors en liste simple).
- Non : dans un conteneur en `display: grid` ou sous un ancêtre en `overflow: hidden` : `sticky`
  ne fonctionnerait pas.

## Intégration

```html
<link rel="stylesheet" href="cartes-empilees.css">
<script src="cartes-empilees.js" defer></script>

<ol class="bq-empile" data-bq-empile>
  <li class="bq-empile__carte">
    <div>
      <h3>Tour de la baie</h3>
      <p>On longe la côte au moteur puis à la voile, retour avant la renverse.</p>
    </div>
    <figure class="bq-empile__photo" data-bq-point="50% 65%">
      <img src="baie-800.jpg"
           srcset="baie-480.jpg 480w, baie-800.jpg 800w, baie-1200.jpg 1200w"
           sizes="(min-width: 700px) 45vw, 90vw"
           width="1200" height="900" alt="Le voilier au mouillage devant la plage"
           loading="lazy" decoding="async">
      <figcaption class="bq-empile__legende">Mouillage devant la plage. Photo : Prénom Nom</figcaption>
    </figure>
  </li>
  <li class="bq-empile__carte">…</li>
  <li class="bq-empile__carte">…</li>
</ol>
```

Chaque carte doit avoir un fond opaque (elle recouvre la précédente). Donner aux cartes une
hauteur minimale commune (`min-height: 60vh` par exemple) rend la pile régulière. La mise en page
de la carte (texte à gauche, photo à droite) reste la vôtre ; `__photo` et `__legende` sont
fournis, et facultatifs.

### Avec vos photos

- **Ratio réservé** : tous les cadres `__photo` prennent `--bq-empile-ratio` (4:3 par défaut),
  plafonné à `--bq-empile-photo-haut` (56vh). Les cartes gardent donc la même hauteur quelles que
  soient les photos, et la pile ne bouge pas à leur chargement : c'est ce qui la rend régulière.
- **Cadrage** : `data-bq-point="50% 65%"` sur le cadre ou l'image. Quand la carte est recouverte,
  seul son bord haut reste visible : le sujet n'a pas besoin d'y être.
- **Légende** : posée sur le bas de la photo, texte clair sur un voile (`--bq-empile-voile`) qui
  tient 4,5:1 même sur une photo claire. Y mettre le crédit.
- **Poids conseillé** : 1200 px de large au plus (80 à 140 ko en AVIF ou WebP), `sizes` à la
  largeur réelle de la photo dans la carte. `loading="lazy"` convient : chaque photo arrive avant
  sa carte ; en attendant le cadre montre `--bq-photo-teinte`.
- **Combien** : une photo par carte, trois à six cartes.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-empile-haut` | `72px` | distance entre le haut de l'écran et la première carte collée |
| `--bq-empile-cran` | `16px` | décalage vertical entre deux cartes empilées (la tranche visible) |
| `--bq-empile-ecart` | `var(--e-6)` = 40 px | espace entre deux cartes avant empilement |
| `--bq-empile-fin` | `0px` | marge sous la dernière carte, pendant laquelle la pile reste collée |
| `data-bq-empile-reduction` | `0.05` | réduction par carte posée dessus (`0` = aucune) |
| `BQ.empile.init(el, { reduction })` | `0.05` | même réglage pour toutes les piles |
| `--bq-empile-ratio` | `4 / 3` | ratio réservé du cadre `__photo` |
| `--bq-empile-photo-haut` | `56vh` | hauteur maximale de la photo, pour que la carte tienne à l'écran |
| `--bq-empile-rayon` | `var(--r-m)` | arrondi du cadre photo |
| `--bq-empile-voile` | `0.72` | opacité du voile sous la légende |
| `data-bq-point` (cadre `__photo` ou image) | `50% 50%` | point d'intérêt de la photo |
| `--bq-photo-teinte` | `var(--c-surface-2)` | couleur du cadre pendant le chargement et en cas d'échec |

## Variantes

- Pile serrée, façon dossier : `--bq-empile-cran: 8px` et `data-bq-empile-reduction="0.03"`.
- Sans réduction, sans JS : ne pas charger le script, l'empilement reste.
- Avec un en-tête fixe : régler `--bq-empile-haut` sur sa hauteur plus une marge.

## Accessibilité et mouvement réduit

Avec `prefers-reduced-motion: reduce`, les cartes redeviennent une liste ordinaire, sans
collage ni réduction. L'ordre du DOM est l'ordre de lecture, rien n'est masqué aux lecteurs
d'écran. Si une carte dépasse la hauteur de l'écran, la pile est désactivée (classe
`bq-empile--plat`) pour que son contenu reste entièrement lisible.

## Performance

N'anime que `transform`. Les positions naturelles des cartes sont mesurées au chargement et à
chaque changement de taille (ResizeObserver sur `body`), au chargement de chaque photo et sur
`bq:photos`, jamais dans la boucle. La boucle
`requestAnimationFrame` ne tourne que lorsque la pile est à l'écran et n'écrit que si l'échelle
d'une carte change.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Pile({ cartes }) {
  const ref = useRef(null);
  useEffect(() => {
    const r = window.BQ.empile.init(ref.current);
    return () => r.destroy();
  }, [cartes.length]);
  return (
    <ol ref={ref} className="bq-empile" data-bq-empile>
      {cartes.map((c) => <li key={c.id} className="bq-empile__carte">{c.contenu}</li>)}
    </ol>
  );
}
```

Charger `cartes-empilees.js` une fois (`<Script strategy="afterInteractive">`) ou transformer
l'IIFE en module : remplacer `BQ.empile = { init }` par `export { init }`.
