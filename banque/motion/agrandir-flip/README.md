# Agrandir (FLIP)

## Ce que ça fait

Un visuel s'ouvre en grandissant depuis sa place exacte (technique FLIP, 0,95 s, origine en bas à
gauche), dans un calque plein écran ou limité à un élément, puis se referme en y revenant. L'agrandi
peut porter un titre et des pins numérotés avec info-bulle.

## Quand s'en servir / quand l'éviter

- Oui : galerie, photo de produit, visuel d'un carrousel, plan ou schéma à détailler avec des pins.
- Non : pour naviguer entre beaucoup d'images (pas de suivant / précédent), pour de la vidéo, ou
  quand la vignette est déjà à sa taille maximale.

## Intégration

```html
<link rel="stylesheet" href="agrandir-flip.css">
<script src="agrandir-flip.js" defer></script>

<!-- le plus simple : une image -->
<img data-bq-flip src="planche-640.jpg" width="1200" height="1600"
     alt="Planche posée contre le mur de l'atelier" loading="lazy" decoding="async">

<!-- un lien vers la grande image (marche aussi sans JS) -->
<a href="planche-1920.jpg" data-bq-flip data-bq-flip-titre="Le shape terminé">
  <img src="planche-640.jpg" width="1200" height="1600" alt="Planche terminée">
</a>

<!-- dans un calque, avec des pins -->
<button type="button" data-bq-flip data-bq-flip-dans="#scene"
        data-bq-flip-pins='[{"x":50,"y":20,"titre":"Planche","texte":"Shape à la main.","id":"planche"}]'>
  <img src="look.jpg" width="1200" height="1600" alt="Planche debout dans l'atelier">
</button>
```

La vignette peut être recadrée (`object-fit: cover`) : le trajet part de la partie visible et
dévoile le reste de la photo. Une simple `<img>` reçoit `role="button"`, `tabindex="0"` et un nom
accessible tiré de son `alt`.

API : `BQ.flip.init(racine, options)` renvoie `{ destroy, ouvrir(el, options), fermer() }`.
Sans passer par `init` : `BQ.flip.ouvrir(el, { titre, surtitre, src, dans, pins, indication })` et
`BQ.flip.fermer()`. Un seul agrandi à la fois.

Évènements émis sur le déclencheur (ils remontent jusqu'à `document`) :

- `bq:flip:ouvre`, `detail: { titre, image }` ; `bq:flip:ferme`, `detail: { titre }`.
- `bq:flip:pin`, `detail: { index, id, titre, action }` avec `action` = `survol`, `quitte` ou `clic`.

Évènements écoutés sur `document`, calque ouvert : `bq:look:actif` (`{ id | index, actif }`, émis par
`composants/liste-produits-look`) et `bq:points:actif` (`{ index }`, émis par
`composants/points-chauds`) : le pin désigné s'allume.

`motion/carrousel-anneau` se sert de cette pièce quand elle est chargée, sans rien configurer.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-flip` | requis | sur une `img`, un `a`, un `button` ou une `figure` qui contient l'image |
| `data-bq-flip-titre` | `figcaption`, sinon `alt` | titre de l'agrandi |
| `data-bq-flip-surtitre` | aucun | petite ligne au-dessus du titre |
| `data-bq-flip-src` | `href` du lien, sinon l'image | image plus grande, posée une fois chargée |
| `data-bq-flip-dans` | plein écran | sélecteur de l'élément que le calque couvre |
| `data-bq-flip-pins` | aucun | JSON `[{ x, y, titre, texte, id }]`, x et y en % du visuel |
| `data-bq-flip-indication` | `Échap ou un clic à côté pour fermer` | texte du bas |
| `--bq-flip-duree` | `0.95s` | durée du trajet |
| `--bq-flip-courbe` | `cubic-bezier(0.22, 1, 0.36, 1)` | courbe du trajet |
| `--bq-flip-fond` | `--c-fond` | couleur du calque |
| `--bq-flip-fond-opacite` | `1` | opacité du calque |
| `--bq-flip-haut` / `--bq-flip-bas` / `--bq-flip-marge` | `76px` / `56px` / gouttière | place laissée au titre et à l'indication |
| `--bq-flip-pin-fond` / `--bq-flip-pin-texte` | `#fbf7f0` / `#1f1b16` | couleurs des pastilles |
| `--bq-flip-z` | `100` | empilement du calque |

## Variantes

- Plein écran (défaut) : dialogue modal, focus piégé, la page ne défile pas dessous.
- `data-bq-flip-dans="#colonne"` : le calque ne couvre que cet élément, le reste de la page reste
  utilisable (un panneau de produits à côté, par exemple).
- Fond sombre : `--bq-flip-fond: #14120f` et `color` clair sur `.bq-flip`.

## Accessibilité et mouvement réduit

Le calque est un `role="dialog"` nommé d'après le titre (modal en plein écran). Le focus va sur le
bouton fermer, Tab reste dans le calque en plein écran, Échap ferme, et le focus revient sur le
déclencheur. Les pins sont des boutons avec `aria-expanded` et une info-bulle `role="tooltip"`,
visibles au survol, au focus et au clic. L'image d'origine est masquée pendant l'agrandi.

Avec `prefers-reduced-motion: reduce` : pas de trajet, l'agrandi apparaît et disparaît d'un coup,
pins sans onde ni apparition en ressort.

## Performance

Le calque est créé à l'ouverture et retiré à la fermeture : rien dans la page au repos, aucun
`requestAnimationFrame`. Seuls `transform`, `clip-path` et `opacity` sont animés. L'image plus
grande (`data-bq-flip-src`) n'est demandée qu'à l'ouverture.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Agrandir({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const inst = window.BQ.flip.init(ref.current);
    return () => inst.destroy();
  }, []);
  return <div ref={ref}>{children}</div>; // les enfants portent data-bq-flip
}
```

Charger `agrandir-flip.js` une fois (`<Script src strategy="afterInteractive">`).
