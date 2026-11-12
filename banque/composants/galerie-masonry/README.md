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
    <a class="bq-galerie__lien" href="pres-2400.jpg">
      <img src="pres-640.jpg"
           srcset="pres-320.jpg 320w, pres-640.jpg 640w, pres-960.jpg 960w"
           sizes="(min-width: 900px) 33vw, 50vw"
           width="1800" height="2400" alt="Un voilier sous grand-voile et génois, vu de travers"
           loading="lazy" decoding="async">
    </a>
    <figcaption class="bq-galerie__legende">
      Le 8 mètres au près dans la baie
      <span class="bq-galerie__credit">Photo : Prénom Nom</span>
    </figcaption>
  </figure>
  <!-- un <figure> par image -->
</div>
```

Le `href` pointe vers la grande image : sans JS, le lien l'ouvre simplement. La visionneuse
choisit la plus grande version disponible, dans cet ordre : `data-bq-grande` (sur le lien ou
l'image), le `href` s'il ne vaut pas `#`, le plus grand candidat du `srcset` de la vignette, puis
la vignette elle-même. `width` et `height` sont ceux de la photo d'origine : ils réservent la place
de chaque vignette, portrait ou paysage.
Le `alt` décrit l'image, la légende la situe, le crédit nomme l'auteur : les trois sont repris
dans la visionneuse.

### Avec vos photos

- **Portrait et paysage mêlés.** C'est le cas prévu : chaque vignette garde le format de sa photo,
  les colonnes absorbent les différences. Avec la variante `bq-galerie--recadree`, toutes les
  vignettes prennent le même format (`--bq-galerie-ratio`) et sont recadrées ; la visionneuse
  montre toujours la photo entière, jamais coupée.
- **Point d'intérêt.** Utile seulement avec `bq-galerie--recadree` : `data-bq-point="70% 40%"`
  sur l'image.
- **Grande taille.** La vignette déjà chargée s'affiche tout de suite dans la visionneuse, la
  grande version la remplace quand elle est arrivée ; la photo suivante est préchargée. Si la
  grande version manque, la vignette reste.
- **Photo claire ou sombre.** Aucun texte sur les photos. La visionneuse a le fond du thème
  (`--bq-galerie-vue-fond`) : pour des photos très claires, lui donner un fond foncé.
- **Crédit.** `span.bq-galerie__credit` dans la légende ; il est repris sous la grande photo.
- **Photo absente.** Le script garde la teinte `--bq-galerie-teinte` à la place de la vignette
  (au format donné par `width` et `height`), sans icône cassée.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-galerie-colonnes` | `3` | nombre maximal de colonnes |
| `--bq-galerie-largeur` | `240px` (140 px sous 560 px) | largeur minimale d'une colonne |
| `--bq-galerie-gouttiere` | `var(--e-4)` = 16 px | écart entre images |
| `--bq-galerie-rayon` | `var(--r-s)` | rayon des vignettes |
| `data-bq-grande` (sur le lien ou l'image) | aucun | adresse de la version affichée dans la visionneuse |
| `--bq-galerie-ratio` | `1` | format commun des vignettes, avec `bq-galerie--recadree` |
| `data-bq-point` (sur l'image) | `50% 50%` | point d'intérêt, avec `bq-galerie--recadree` |
| `--bq-galerie-teinte` | `var(--c-surface-2)` | couleur d'une vignette avant son arrivée, et si elle manque |
| `--bq-galerie-fondu` | `var(--d-moyen)` | durée du fondu d'arrivée d'une vignette |
| `--bq-galerie-vue-fond` | `var(--c-fond)` | fond de la visionneuse |
| `data-bq-galerie-titre` | « Visionneuse de la galerie » | nom annoncé de la visionneuse |
| `data-bq-galerie-boucle="non"` | boucle active | arrête la navigation à la première et à la dernière image |
| `BQ.galerie.init(el, { boucle, textes: { fermer, precedent, suivant, titre } })` | | mêmes réglages et libellés par le code |

## Variantes

- `bq-galerie--recadree` : vignettes au même format (`--bq-galerie-ratio: 4 / 5`), recadrées sur
  leur point d'intérêt.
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
n'est téléchargée qu'à l'ouverture, la suivante juste après. Vignettes en `srcset` de 320 à 960
pixels, grande version autour de 2400 pixels.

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
