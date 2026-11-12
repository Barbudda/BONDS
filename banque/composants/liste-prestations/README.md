# Liste de prestations

## Ce que ça fait

Présente les prestations en liste éditoriale : une ligne par prestation, numérotée, avec son nom
en grand, une phrase de détail, la durée et le prix « à partir de » alignés à droite. Des filets
séparent les lignes, il n'y a pas de cartes. CSS seul.

## Quand s'en servir / quand l'éviter

- Oui : quatre à douze prestations qui se comparent sur les mêmes critères (durée, prix), chez un
  artisan, un atelier, un loueur.
- Non : pour deux offres à opposer (un tableau comparatif), ou quand chaque prestation a besoin
  d'une photo.

## Intégration

```html
<link rel="stylesheet" href="liste-prestations.css">

<ol class="bq-prestations">
  <li class="bq-prestations__item">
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

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-prestations-taille` | `var(--t-2xl)` | corps du nom |
| `--bq-prestations-espace` | `var(--e-5)` = 24 px | marge haute et basse d'une ligne |
| `--bq-prestations-num` | `2.5rem` (3,5 rem au-dessus de 860 px) | largeur de la colonne des numéros |
| `--bq-prestations-depart` | `0` | numéro précédant le premier (mettre `4` pour reprendre à 05) |

Les deux colonnes de droite mesurent 8,5 rem et 9,5 rem : assez pour « Une demi-journée » et
« 1 250 € ». Un libellé plus long se règle dans la règle `.bq-prestations__meta` du CSS.

## Variantes

- `bq-prestations--dense` : lignes serrées et noms plus petits, pour une grille tarifaire longue.
- `bq-prestations--sans-numero` : retire la colonne des numéros.

## Accessibilité et mouvement réduit

Liste ordonnée, un titre par prestation, durée et prix en `<dl>` : un lecteur d'écran annonce
« À partir de, 280 euros ». Le numéro décoratif vient du CSS et double la numérotation native de
la liste, il n'est pas relu. Seule transition : le soulignement du lien, coupée avec
`prefers-reduced-motion: reduce`.

Un prix affiché doit être un prix pratiqué. S'il dépend d'un devis, l'écrire dans le chapeau de
la section plutôt que d'inventer un plancher.

## Performance

Aucun JS, aucune image.

## Avec React / Next.js

Pas de script : copier le balisage en JSX et importer le CSS, puis produire les `<li>` avec un
`map` sur les prestations.
