# Galerie masonry

## Ce que ça fait

Range des images de formats différents en colonnes CSS, chacune avec sa légende et son crédit, et
ouvre une visionneuse plein écran pilotable au clavier. La mise en page ne demande aucun calcul
JS ; le script ne s'occupe que de la visionneuse.

## Quand s'en servir / quand l'éviter

- Oui : huit à quarante photos de formats mêlés (portfolio, réalisations d'un atelier, vie d'un
  lieu).
- Non : quand l'ordre de lecture compte (les colonnes CSS se lisent de haut en bas puis colonne
  suivante, pas ligne par ligne), ou pour trois ou quatre images : une composition à la main sera
  meilleure.

## Intégration

```html
<link rel="stylesheet" href="galerie-masonry.css">
<script src="galerie-masonry.js" defer></script>

<div class="bq-galerie" data-bq-galerie data-bq-galerie-titre="Photos de la flotte">
  <figure class="bq-galerie__item">
    <a class="bq-galerie__lien" href="grandes/pres.avif">
      <img src="vignettes/pres.avif" alt="Un voilier sous grand-voile et génois, vu de travers"
           width="600" height="760" loading="lazy">
    </a>
    <figcaption class="bq-galerie__legende">
      Le 8 mètres au près dans la baie
      <span class="bq-galerie__credit">Photo : nom de l'auteur</span>
    </figcaption>
  </figure>
  <!-- un <figure> par image -->
</div>
```

Le `href` pointe vers la grande image : sans JS, le lien l'ouvre simplement. Si le `href` vaut
`#`, la visionneuse affiche une copie de la vignette (c'est ce que fait la démo, dessinée en SVG).
Le `alt` décrit l'image, la légende la situe, le crédit nomme l'auteur : les trois sont repris
dans la visionneuse.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-galerie-colonnes` | `3` | nombre maximal de colonnes |
| `--bq-galerie-largeur` | `240px` (140 px sous 560 px) | largeur minimale d'une colonne |
| `--bq-galerie-gouttiere` | `var(--e-4)` = 16 px | écart entre images |
| `--bq-galerie-rayon` | `var(--r-s)` | rayon des vignettes |
| `--bq-galerie-vue-fond` | `var(--c-fond)` | fond de la visionneuse |
| `data-bq-galerie-titre` | « Visionneuse de la galerie » | nom annoncé de la visionneuse |
| `data-bq-galerie-boucle="non"` | boucle active | arrête la navigation à la première et à la dernière image |
| `BQ.galerie.init(el, { boucle, textes: { fermer, precedent, suivant, titre } })` | | mêmes réglages et libellés par le code |

## Variantes

- Quatre colonnes serrées : `style="--bq-galerie-colonnes: 4; --bq-galerie-gouttiere: 8px"`.
- Sans légende sous les vignettes : garder le `figcaption` et le masquer visuellement, la
  visionneuse continue de l'afficher.

## Accessibilité et mouvement réduit

La visionneuse est un `<dialog>` ouvert avec `showModal()` : le reste de la page devient inerte,
le focus est retenu dedans, Échap ferme. Flèches gauche et droite, Début et Fin changent d'image,
le compteur « 3 / 8 » est annoncé (`aria-live`). À la fermeture, le focus revient sur la vignette
de l'image affichée en dernier, pas sur celle d'origine : on garde sa place dans la galerie.
Boutons de 44 px avec libellé visible. Ctrl ou Maj + clic ouvre la grande image dans un onglet,
comme un lien normal. Avec `prefers-reduced-motion: reduce`, l'ouverture est immédiate.

## Performance

Colonnes CSS : zéro JS de mise en page, pas de recalcul au redimensionnement. Donner `width` et
`height` à chaque vignette (pas de saut de mise en page) et `loading="lazy"`. La grande image
n'est téléchargée qu'à l'ouverture.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Galerie({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const g = window.BQ.galerie.init(ref.current);
    return () => g.destroy();
  }, []);
  return <div ref={ref} className="bq-galerie" data-bq-galerie>{children}</div>;
}
```

`destroy()` retire le `<dialog>` ajouté à `<body>`. Les vignettes sont relues à chaque ouverture :
une liste qui change entre deux rendus ne demande pas de réinitialiser.
