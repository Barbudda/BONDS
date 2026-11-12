# Liste de prestations

## Ce que ça fait

Présente les prestations en liste éditoriale : une ligne par prestation, numérotée, avec son nom
en grand, une phrase de détail, la durée et le prix « à partir de » alignés à droite. Des filets
séparent les lignes, il n'y a pas de cartes. Chaque ligne peut porter une petite photo.

## Quand s'en servir / quand l'éviter

- Oui : quatre à douze prestations qui se comparent sur les mêmes critères (durée, prix), chez un
  artisan, un atelier, un loueur.
- Non : pour deux offres à opposer (un tableau comparatif), ou quand chaque prestation a besoin
  d'une grande photo (la vignette de la liste fait 11 rem).

## Intégration

```html
<link rel="stylesheet" href="liste-prestations.css">
<script src="liste-prestations.js" defer></script> <!-- seulement s'il y a des photos -->

<ol class="bq-prestations">
  <li class="bq-prestations__item">
    <!-- photo facultative -->
    <figure class="bq-prestations__photo">
      <img src="polissage-352.jpg" srcset="polissage-176.jpg 176w, polissage-352.jpg 352w, polissage-528.jpg 528w"
           sizes="176px" width="528" height="396" alt="Reflet net d'un néon sur un capot noir"
           data-bq-point="50% 40%" loading="lazy" decoding="async">
    </figure>
    <div class="bq-prestations__corps">
      <h3 class="bq-prestations__nom"><a href="/prestations/polissage">Polissage en une passe</a></h3>
      <p class="bq-prestations__detail">Une phrase qui dit pour qui et pour quoi.</p>
    </div>
    <dl class="bq-prestations__meta">
      <div><dt>Durée</dt><dd>1 jour</dd></div>
      <div class="bq-prestations__prix"><dt>À partir de</dt><dd>280 €</dd></div>
    </dl>
  </li>
  <!-- un <li> par prestation -->
</ol>
```

`<ol>` si l'ordre a un sens (du plus léger au plus complet), `<ul>` sinon. Le numéro est produit
par un compteur CSS, rien à saisir. Le lien sur le nom est facultatif. Adapter le niveau de titre
(`h3`) à la page.

### Avec vos photos

- **Toutes les lignes ou aucune.** Sur grand écran, la photo crée une colonne : une ligne sans
  photo n'est plus alignée avec les autres.
- **Format.** Vignette de 11 rem de large (`--bq-prestations-photo`) en `4 / 3`
  (`--bq-prestations-ratio`), au-dessus du nom en mobile, à gauche du nom sur grand écran. Portrait
  ou paysage, tout est recadré au même format : choisir un détail parlant plutôt qu'une vue
  d'ensemble, illisible à cette taille.
- **Point d'intérêt.** `data-bq-point` sur l'image.
- **Photo claire ou sombre.** Aucun texte sur les photos. Une photo très claire se fond dans le
  fond de page : `--bq-prestations-rayon` et la teinte du cadre n'y changent rien, préférer des
  photos qui ont un bord.
- **Crédit.** Pas de place sur une vignette de cette taille : créditer une fois, sous la liste
  (« Photos : Prénom Nom »).
- Le script est facultatif : sans lui la photo s'affiche, cadrée au centre, dans son format réservé. Avec lui, `data-bq-point` est lu, la photo entre en fondu une fois chargée, et un fichier manquant laisse la teinte d'attente au lieu d'une icône cassée.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-prestations-taille` | `var(--t-2xl)` | corps du nom |
| `--bq-prestations-espace` | `var(--e-5)` = 24 px | marge haute et basse d'une ligne |
| `--bq-prestations-num` | `2.5rem` (3,5 rem au-dessus de 860 px) | largeur de la colonne des numéros |
| `--bq-prestations-depart` | `0` | numéro précédant le premier (mettre `4` pour reprendre à 05) |
| `--bq-prestations-photo` | `11rem` | largeur de la vignette |
| `--bq-prestations-ratio` | `4 / 3` | format réservé de la vignette |
| `data-bq-point` (sur l'image) ou `--bq-prestations-point` | `50% 50%` | point d'intérêt d'une photo |
| `--bq-prestations-teinte` | `var(--c-surface-2)` | couleur du cadre avant l'arrivée de la photo, et si elle manque |
| `--bq-prestations-rayon` | `var(--r-s)` | arrondi de la vignette |

Les deux colonnes de droite mesurent 8,5 rem et 9,5 rem : assez pour « Une demi-journée » et
« 1 250 € ». Un libellé plus long se règle dans la règle `.bq-prestations__meta` du CSS.

## Variantes

- `bq-prestations--dense` : lignes serrées et noms plus petits, pour une grille tarifaire longue.
- `bq-prestations--sans-numero` : retire la colonne des numéros.

## Accessibilité et mouvement réduit

Liste ordonnée, un titre par prestation, durée et prix en `<dl>` : un lecteur d'écran annonce
« À partir de, 280 euros ». Le numéro décoratif vient du CSS et double la numérotation native de
la liste, il n'est pas relu. Transitions : le soulignement du lien et le fondu d'arrivée des
photos, coupées avec `prefers-reduced-motion: reduce`.

Un prix affiché doit être un prix pratiqué. S'il dépend d'un devis, l'écrire dans le chapeau de
la section plutôt que d'inventer un plancher.

## Performance

Sans photos : aucun JS, aucune image. Avec : vignettes de 176 à 528 pixels, `sizes="176px"`,
`loading="lazy"`, script facultatif de 2,4 ko.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Prestations({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const p = window.BQ.prestations.init(ref.current);
    return () => p.destroy();
  }, []);
  return <ol ref={ref} className="bq-prestations">{children}</ol>;
}
```

Le script ne sert qu'aux photos (point d'intérêt, fondu, échec) ; sans photo, copier le balisage en
JSX et importer le CSS suffit. Avec `next/image`, garder le cadre et passer `fill` et `sizes` à
l'image : le cadre réserve le format.

Produire les `<li>` avec un `map` sur les prestations.
