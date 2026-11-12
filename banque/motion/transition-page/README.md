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

Élément partagé, même nom sur la page de départ et la page d'arrivée :

```html
<img class="bq-transition-partage" style="--bq-transition-nom: fiche-first-30" src="…" alt="…">
```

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
