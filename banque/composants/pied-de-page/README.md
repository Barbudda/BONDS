# Pied de page

## Ce que ça fait

Pied de page complet : coordonnées dans une balise `<address>`, horaires, colonnes de liens, un
grand mot-signature coupé par le bas de la page, puis la ligne des mentions. CSS seul.

## Quand s'en servir / quand l'éviter

- Oui : tout site vitrine d'un lieu physique, où le bas de page est l'endroit où l'on vient
  chercher l'adresse et les horaires.
- Non : page d'atterrissage à une seule action (un pied réduit aux mentions suffit). Ne pas y
  ajouter de formulaire d'inscription par réflexe : sans lettre réellement envoyée, il ne sert à
  rien.

## Intégration

```html
<link rel="stylesheet" href="pied-de-page.css">

<footer class="bq-pied">
  <div class="bq-pied__haut">
    <div class="bq-pied__lieu">
      <address class="bq-pied__adresse">
        <strong>Nom du lieu</strong>
        Numéro et rue<br>
        Code postal Ville<br>
        <a href="tel:+33…">Téléphone</a><br>
        <a href="mailto:…">Adresse e-mail</a>
      </address>
      <div>
        <h2 class="bq-pied__titre">Horaires</h2>
        <dl class="bq-pied__horaires">
          <dt>Mercredi à samedi</dt><dd>12 h à 14 h, 19 h 30 à 21 h 30</dd>
          <dt>Lundi et mardi</dt><dd>Fermé</dd>
        </dl>
      </div>
    </div>
    <div class="bq-pied__colonnes">
      <nav aria-labelledby="pied-table">
        <h2 class="bq-pied__titre" id="pied-table">La table</h2>
        <ul class="bq-pied__liens">
          <li><a href="/carte">La carte de la semaine</a></li>
          <li><a href="/reserver">Réserver</a></li>
        </ul>
      </nav>
      <!-- une <nav> par colonne -->
    </div>
  </div>
  <p class="bq-pied__signature" aria-hidden="true">Le Lavoir</p>
  <div class="bq-pied__bas">
    <p class="bq-pied__droits">© 2026 Nom du lieu</p>
    <ul>
      <li><a href="/mentions-legales">Mentions légales</a></li>
      <li><a href="/confidentialite">Confidentialité</a></li>
    </ul>
  </div>
</footer>
```

Le mot-signature est décoratif (`aria-hidden`) : le nom figure déjà dans l'adresse. Il doit rester
court, un ou deux mots. Les coordonnées de la démo sont factices, à remplacer avant mise en ligne.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-pied-fond` | `var(--c-surface)` | fond du pied de page |
| `--bq-pied-colonnes` | `3` | nombre de colonnes de liens au-dessus de 860 px |
| `--bq-pied-taille` | `clamp(4rem, 19vw, 20rem)` | corps du mot-signature ; baisser au-delà de neuf lettres |
| `--bq-pied-graisse` | `400` | graisse du mot-signature |
| `--bq-pied-encre-signature` | couleur du texte | couleur du mot-signature |

## Variantes

- `bq-pied--inverse` : fond `--c-texte`, texte `--c-fond`, texte secondaire recalculé.
- `bq-pied--signature-accent` : mot-signature en `--c-accent` (éviter avec `--inverse` si
  l'accent est sombre).

## Accessibilité et mouvement réduit

`<footer>`, `<address>`, une `<nav>` nommée par colonne, horaires en `<dl>`. Les titres de colonne
sont des `h2` de petit corps : adapter le niveau à la page. Liens de 32 px de haut au minimum,
focus visible. Le soulignement au survol est la seule transition, coupée avec
`prefers-reduced-motion: reduce`. Les liens « Mentions légales » et « Confidentialité » doivent
pointer vers des pages réelles dès que le site a un formulaire ou une mesure d'audience.

## Performance

Aucun JS, aucune image. Le mot-signature est du texte : rien à charger de plus que la police du
titre.

## Avec React / Next.js

Pas de script : copier le balisage en JSX et importer le CSS. L'année se calcule côté serveur
(`new Date().getFullYear()`) pour éviter un écart d'hydratation.
