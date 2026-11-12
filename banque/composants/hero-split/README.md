# Hero split

## Ce que ça fait

Coupe l'écran en deux : le texte d'un côté, le média bord à bord de l'autre. Sous 820 px le média
passe au-dessus et le panneau de texte remonte dessus, décollé d'un bord pour laisser voir l'image.

## Quand s'en servir / quand l'éviter

- Oui : quand le texte et l'image ont le même poids (un restaurant et sa salle, un artisan et son
  geste), et sur les pages intérieures avec la variante inversée pour alterner.
- Non : avec une image panoramique (elle sera recadrée en portrait), ou si le titre dépasse dix
  mots : la moitié d'écran ne suffit plus.

## Intégration

```html
<link rel="stylesheet" href="hero-split.css">

<section class="bq-hero-split">
  <div class="bq-hero-split__texte">
    <p class="bq-hero-split__repere">Auberge du Lavoir, Sare</p>
    <h1 class="bq-hero-split__titre">La carte change quand le <em>marché</em> change</h1>
    <p class="bq-hero-split__chapeau">Deux phrases concrètes.</p>
    <a class="bq-hero-split__bouton" href="/reserver">Réserver une table</a>
  </div>
  <figure class="bq-hero-split__media">
    <img class="bq-hero-split__image" src="salle.avif" alt="Une table dressée près de la fenêtre"
         width="1200" height="1400" fetchpriority="high">
    <figcaption class="bq-hero-split__legende">Photo : nom de l'auteur</figcaption>
  </figure>
</section>
```

Le texte vient en premier dans le code (ordre de lecture et de tabulation), le CSS place le média
au-dessus en mobile. `__repere` et `__legende` sont facultatifs.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-hero-split-part-texte` | `1fr` | largeur relative de la moitié texte |
| `--bq-hero-split-part-media` | `1fr` | largeur relative de la moitié média (`1.35fr` pour 57 %) |
| `--bq-hero-split-hauteur` | `min(88svh, 800px)` | hauteur minimale sur grand écran |
| `--bq-hero-split-chevauchement` | `var(--e-7)` = 64 px | remontée du panneau sur le média en mobile |
| `--bq-hero-split-ratio-mobile` | `5 / 4` | format du média en mobile |
| `--bq-hero-split-cadrage` | `50% 50%` | `object-position` de l'image |
| `--bq-hero-split-fond` | `var(--c-fond)` | fond du panneau de texte |
| `--bq-hero-split-taille` | `var(--t-3xl)` | corps du titre |

## Variantes

- `bq-hero-split--inverse` : média à gauche sur grand écran ; en mobile le panneau se décolle du
  bord gauche au lieu du droit.
- Panneau teinté : `style="--bq-hero-split-fond: var(--c-surface)"`.

## Accessibilité et mouvement réduit

Le texte n'est jamais posé sur l'image : le panneau qui chevauche a un fond opaque. Ordre du code
égal à l'ordre de lecture. Seule transition : le fond du bouton, coupée avec
`prefers-reduced-motion: reduce`.

## Performance

Aucun JS. L'image est l'élément LCP en mobile : `fetchpriority="high"`, `width` et `height`
renseignés, et un `sizes="(min-width: 820px) 50vw, 100vw"` si elle a un `srcset`.

## Avec React / Next.js

Pas de script : copier le balisage en JSX et importer le CSS. Avec `next/image`, utiliser `fill`
sur grand écran ne convient pas au mode mobile ; préférer `width` / `height` et
`className="bq-hero-split__image"`.
