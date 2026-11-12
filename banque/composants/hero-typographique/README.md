# Hero typographique

## Ce que ça fait

Compose un hero sans image, comme une ouverture de magazine : une ligne courte en grotesque, un
mot géant en serif, une ligne en italique décalée vers la droite, puis un bas de page en deux
colonnes inégales avec le chapeau et un seul bouton. CSS seul.

## Quand s'en servir / quand l'éviter

- Oui : quand le client n'a pas de photo à la hauteur, quand la promesse tient en une phrase qui
  se découpe bien, ou pour une page intérieure qui doit changer de rythme.
- Non : si la phrase n'a pas de mot fort de huit lettres ou moins à isoler, ou si les polices du
  thème n'ont pas d'italique dessinée (une fausse italique penchée se voit).

## Intégration

```html
<link rel="stylesheet" href="hero-typographique.css">

<section class="bq-hero-typo">
  <div class="bq-hero-typo__tete">
    <p>La Feuillée, maison de thé à Bayonne</p>
    <p>Dégustation au comptoir le samedi matin</p>
  </div>
  <h1 class="bq-hero-typo__titre">
    <span class="bq-hero-typo__ligne bq-hero-typo__ligne--petite">Le thé se choisit</span>
    <span class="bq-hero-typo__ligne bq-hero-typo__ligne--geante">feuille</span>
    <span class="bq-hero-typo__ligne bq-hero-typo__ligne--italique">après feuille</span>
  </h1>
  <div class="bq-hero-typo__bas">
    <p class="bq-hero-typo__chapeau">Deux ou trois phrases concrètes.</p>
    <div class="bq-hero-typo__action">
      <p class="bq-hero-typo__note">Une précision utile, facultative.</p>
      <a class="bq-hero-typo__bouton" href="/thes">Parcourir les thés du moment</a>
    </div>
  </div>
</section>
```

Les trois `span` forment un seul `h1` : un lecteur d'écran lit la phrase d'un trait, « Le thé se
choisit feuille après feuille ». Garder une espace ou un retour à la ligne entre les `span`.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-hero-typo-geante` | `clamp(4.5rem, 21vw, 19rem)` | corps du mot géant ; baisser pour un mot de plus de huit lettres |
| `--bq-hero-typo-graisse` | `400` | graisse du mot géant |
| `--bq-hero-typo-retrait` | `clamp(24px, 28%, 420px)` | décalage de la ligne en italique |
| `--bq-hero-typo-fond` | `var(--c-fond)` | fond de la section |
| `--bq-hero-typo-filet` | `var(--c-texte)` | couleur du filet de tête |

Repère pour le mot géant : compter environ 0,5 em par lettre. À 21vw, huit lettres occupent
84 % de la largeur d'écran. Dix lettres : `17vw`. Douze : `14vw`.

## Variantes

- `bq-hero-typo--accent` : le mot géant prend `--c-accent`.
- `bq-hero-typo--droite` : petite ligne et mot géant calés à droite, italique ramenée à gauche.
- L'ordre des lignes est libre : la géante peut venir en premier, l'italique au milieu.

## Accessibilité et mouvement réduit

Un seul titre, lu en une phrase. Le mot géant en accent reste au-dessus de 3:1 (texte de grand
corps) ; les petits textes utilisent `--c-texte` et `--c-texte-doux`. Aucune animation hors la
transition du bouton, coupée avec `prefers-reduced-motion: reduce`.

## Performance

Aucun JS, aucune image : le LCP est le titre. Précharger la serif du titre
(`<link rel="preload" as="font" …>`) et lui donner `font-display: swap` avec une police de repli
aux métriques proches, sinon le mot géant saute au chargement.

## Avec React / Next.js

Pas de script : copier le balisage en JSX et importer le CSS. Avec `next/font`, exposer la serif
dans `--f-titre` et vérifier que l'italique est bien chargée (`style: ["normal", "italic"]`).
