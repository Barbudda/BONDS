# Transition de page

## Ce que ça fait

Anime le passage d'une page à l'autre avec la View Transitions API du navigateur : fondu,
glissement court ou rideau, plus des éléments partagés qui voyagent d'une page à la suivante. Une
feuille CSS suffit entre deux documents ; le script couvre les changements de vue dans une même
page.

## Quand s'en servir / quand l'éviter

- Oui : site vitrine multi-pages classique (HTML statique, Astro, Next.js en pages rendues côté
  serveur), passage liste vers fiche avec une vignette partagée, onglets ou étapes dans une page.
- Non : pour masquer une page lente (la transition attend le chargement, elle ne l'accélère pas),
  avec une durée de plus de 600 ms sur un site où l'on navigue beaucoup, avec un élément partagé
  dont le nom apparaît deux fois dans la page (la transition est alors annulée).

## Intégration

Entre deux documents, sur **chaque** page :

```html
<html lang="fr" data-bq-transition-type="glisse">
<link rel="stylesheet" href="transition-page.css">
```

Élément partagé, même nom sur la page de départ et la page d'arrivée. Pour un titre, la classe
`bq-transition-partage` suffit. Pour une photo, c'est le cadre `bq-transition__photo` qui porte le
nom : la vignette de la liste devient la photo du hero de la fiche.

Page liste :

```html
<script src="transition-page.js" defer></script>

<a href="/chantiers/first-30" data-bq-transition-precharge="first-30-1600.jpg">
  <span class="bq-transition__photo bq-transition-partage" style="--bq-transition-nom: fiche-first-30">
    <img src="first-30-480.jpg"
         srcset="first-30-480.jpg 480w, first-30-800.jpg 800w, first-30-1600.jpg 1600w"
         sizes="(min-width: 900px) 30vw, 92vw"
         width="1600" height="1067" alt="Coque du First 30 sur son ber"
         loading="lazy" decoding="async">
  </span>
  <span class="bq-transition-partage" style="--bq-transition-nom: titre-first-30">Carénage d'un First 30</span>
</a>
```

Page fiche :

```html
<script src="transition-page.js" defer blocking="render"></script>

<figure class="bq-transition__photo bq-transition-partage"
        style="--bq-transition-nom: fiche-first-30; --bq-transition-ratio: 3 / 2" data-bq-point="50% 60%">
  <img src="first-30-1600.jpg"
       srcset="first-30-800.jpg 800w, first-30-1600.jpg 1600w, first-30-2400.jpg 2400w"
       sizes="(min-width: 900px) 56vw, 100vw"
       width="2400" height="1600" alt="Coque du First 30 sur son ber"
       fetchpriority="high" decoding="async">
</figure>
```

### Avec vos photos

- **Même photo des deux côtés**, dans deux ratios si besoin (`--bq-transition-ratio` : 4:3 en
  vignette, 3:2 ou 16:9 en hero). Pendant le voyage, chaque capture remplit le cadre en cover :
  rien n'est étiré. `data-bq-point` garde le sujet dans les deux recadrages.
- **Préchargement** : la transition ne peut partir que si la grande photo est déjà là à
  l'affichage de la fiche. `data-bq-transition-precharge="first-30-1600.jpg"` sur le lien la
  demande et la décode dès le survol, le focus ou le toucher (ajouter
  `data-bq-transition-precharge-srcset` et `-sizes` pour reprendre ceux du hero). Le plus simple :
  faire figurer le fichier du hero dans le `srcset` de la vignette, comme ci-dessus.
- **Jamais de cadre vide** : si la photo du hero n'est pas chargée à l'arrivée, le script lui
  retire son nom le temps de la transition. La vignette s'efface avec l'ancienne page et la photo
  arrive en fondu sur sa teinte (`--bq-photo-teinte`). Pour cela, charger le script sur la fiche
  avec `blocking="render"`.
- **Poids conseillé** : 1600 px pour un hero en demi-largeur, 2400 px en pleine largeur (150 à
  300 ko en AVIF ou WebP), `fetchpriority="high"` sur la fiche.
- **Combien** : une photo partagée par lien, un nom unique par page. Dans une liste, chaque
  vignette a son propre nom (`fiche-<slug>`), repris sur sa fiche.
- Les photos choisies avec « Mes photos » dans la démo ne voyagent vers `page-2.html` que parce
  que la démo en garde une copie réduite le temps de l'onglet : sur un site, ce sont de vrais
  fichiers.

Dans un même document :

```html
<script src="transition-page.js" defer></script>

<nav>
  <a href="#vue-devis" data-bq-transition-vers="devis">Le devis</a>
  <a href="#vue-chantier" data-bq-transition-vers="chantier">Le chantier</a>
</nav>
<div data-bq-transition>
  <section id="vue-devis" data-bq-transition-vue="devis">…</section>
  <section id="vue-chantier" data-bq-transition-vue="chantier">…</section>
</div>
```

Le script masque les vues sauf la première. Pour animer n'importe quel autre changement de DOM :
`BQ.transition.jouer(() => { /* modifier le DOM */ }, "avant")`.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-transition-type` (sur `<html>`) | `fondu` | `fondu`, `glisse` ou `rideau` |
| `--bq-transition-duree` | `480ms` | durée de la transition |
| `--bq-transition-distance` | `32px` | longueur du glissement (glisse, rideau) |
| `--bq-transition-nom` + classe `bq-transition-partage` | `none` | nom de l'élément partagé entre deux pages |
| `--bq-transition-ratio` | `4 / 3` | ratio réservé d'un cadre `bq-transition__photo` (peut différer d'une page à l'autre) |
| `--bq-transition-rayon` | `var(--r-m)` | arrondi du cadre photo ; sur `:root` pour qu'il vaille aussi pendant le voyage |
| `data-bq-point` (cadre photo ou image) | `50% 50%` | point d'intérêt de la photo |
| `--bq-photo-teinte` | `var(--c-surface-2)` | couleur du cadre pendant le chargement et en cas d'échec |
| `data-bq-transition-precharge="url"` (sur un lien) | aucun | photo de la page suivante demandée dès le survol, le focus ou le toucher |
| `BQ.transition.precharger(url, srcset, sizes)` | | même préchargement, à la demande |
| `data-bq-transition` (conteneur) | première vue | active les vues ; une valeur désigne la vue de départ |
| `data-bq-transition-vue="nom"` | requis | déclare une vue |
| `data-bq-transition-vers="nom"` | requis | lien ou bouton qui affiche la vue |
| `data-bq-transition-focus` | la vue | élément de la vue qui reçoit le focus après la bascule |
| `BQ.transition.init(el, { depart })` | première vue | vue de départ en option |

Les variables se posent sur `:root`. Pendant une bascule, le script pose
`data-bq-transition-sens="avant|arriere"` sur `<html>` : le glissement et le rideau s'inversent.

## Variantes

- `fondu` : l'ancienne page s'efface, la nouvelle apparaît. Le plus sûr, convient partout.
- `glisse` : fondu avec 32 px de déplacement vertical. Pour un site éditorial.
- `rideau` : la nouvelle page se découvre de bas en haut par-dessus l'ancienne. Plus marqué, à
  garder pour un portfolio.
- Plus vif : `:root { --bq-transition-duree: 320ms; --bq-transition-distance: 16px; }`.

## Accessibilité et mouvement réduit

Avec `prefers-reduced-motion: reduce`, la règle `@view-transition` n'est pas appliquée et le script
bascule sans transition : navigation normale. Dans un même document, le focus est déplacé sur la
vue affichée (ou sur son élément `data-bq-transition-focus`) et le déclencheur actif porte
`aria-current`. Sans JS, toutes les vues sont visibles et les liens `href="#vue-…"` y mènent. Sans
View Transitions API, tout fonctionne à l'identique, sans animation.

## Performance

Le navigateur anime deux captures de la page sur le compositeur : aucun coût JS par image. Entre
deux documents, la transition démarre quand la nouvelle page est prête à s'afficher ; garder le CSS
critique léger pour ne pas retarder ce moment. Limiter les éléments partagés à deux ou trois par
page, chacun crée une couche.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Vues({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const t = window.BQ.transition.init(ref.current);
    return () => t.destroy();
  }, []);
  return <div ref={ref} data-bq-transition>{children}</div>;
}
```

Pour un état React, envelopper la mise à jour :
`BQ.transition.jouer(() => flushSync(() => setOnglet("chantier")))` (`flushSync` vient de
`react-dom`, il rend le DOM à jour avant la capture). Pour les changements de route de l'App Router,
la feuille CSS seule ne suffit pas (navigation côté client) : activer l'option
`experimental.viewTransition` de Next.js, les animations de ce fichier s'y appliquent telles quelles.
