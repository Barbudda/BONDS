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
<script src="hero-split.js" defer></script>

<section class="bq-hero-split">
  <div class="bq-hero-split__texte">
    <p class="bq-hero-split__repere">Auberge du Lavoir, Sare</p>
    <h1 class="bq-hero-split__titre">La carte change quand le <em>marché</em> change</h1>
    <p class="bq-hero-split__chapeau">Deux phrases concrètes.</p>
    <a class="bq-hero-split__bouton" href="/reserver">Réserver une table</a>
  </div>
  <figure class="bq-hero-split__media">
    <img class="bq-hero-split__image" src="salle-1280.jpg"
         srcset="salle-640.jpg 640w, salle-1280.jpg 1280w, salle-1920.jpg 1920w"
         sizes="(min-width: 820px) 50vw, 100vw"
         width="1920" height="2240" alt="Une table dressée près de la fenêtre"
         data-bq-point="50% 60%" fetchpriority="high" decoding="async">
    <figcaption class="bq-hero-split__legende">Photo : Prénom Nom</figcaption>
  </figure>
</section>
```

Le texte vient en premier dans le code (ordre de lecture et de tabulation), le CSS place le média
au-dessus en mobile. `__repere` et `__legende` sont facultatifs. Un `<picture>` (AVIF, recadrage
mobile par `media`) se met à la place de l'`<img>` : la classe reste sur l'image intérieure.

### Avec vos photos

- **Format.** Sur grand écran le média occupe la moitié de l'écran sur toute la hauteur du hero :
  un cadre presque carré à vertical. En mobile il passe en `5 / 4` et le panneau de texte en
  recouvre le bas sur 64 px. Une photo verticale convient aux deux ; une panoramique perd ses bords.
- **Point d'intérêt.** `data-bq-point="50% 60%"` sur l'image. Sans script :
  `style="--bq-hero-split-point: 50% 60%"` sur la section. En mobile, éviter un sujet tout en bas :
  le panneau passe dessus.
- **Photo claire ou sombre.** Le texte n'est jamais sur la photo, il n'y a pas de voile. La
  légende a son propre fond opaque : elle se lit sur n'importe quelle photo.
- **Crédit.** `figcaption.bq-hero-split__legende`, dans un angle de la photo.
- Le script est facultatif : sans lui la photo s'affiche, cadrée au centre, dans son format réservé. Avec lui, `data-bq-point` est lu, la photo entre en fondu une fois chargée, et un fichier manquant laisse la teinte d'attente au lieu d'une icône cassée.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-hero-split-part-texte` | `1fr` | largeur relative de la moitié texte |
| `--bq-hero-split-part-media` | `1fr` | largeur relative de la moitié média (`1.35fr` pour 57 %) |
| `--bq-hero-split-hauteur` | `min(88svh, 800px)` | hauteur minimale sur grand écran |
| `--bq-hero-split-chevauchement` | `var(--e-7)` = 64 px | remontée du panneau sur le média en mobile |
| `--bq-hero-split-ratio-mobile` | `5 / 4` | format du média en mobile |
| `--bq-hero-split-cadrage` | `50% 50%` | `object-position` de l'image |
| `data-bq-point` (sur l'image) ou `--bq-hero-split-point` | `50% 50%` | point d'intérêt (même rôle que `-cadrage`, lu par le script) |
| `--bq-hero-split-ratio` | aucun | même réglage que `-ratio-mobile`, prioritaire s'il est posé |
| `--bq-hero-split-teinte` | `var(--c-surface-2)` | couleur du média avant l'arrivée de la photo, et si elle manque |
| `--bq-hero-split-fondu` | `var(--d-lent)` | durée du fondu d'arrivée de la photo |
| `--bq-hero-split-fond` | `var(--c-fond)` | fond du panneau de texte |
| `--bq-hero-split-taille` | `var(--t-3xl)` | corps du titre |

## Variantes

- `bq-hero-split--inverse` : média à gauche sur grand écran ; en mobile le panneau se décolle du
  bord gauche au lieu du droit.
- Panneau teinté : `style="--bq-hero-split-fond: var(--c-surface)"`.

## Accessibilité et mouvement réduit

Le texte n'est jamais posé sur l'image : le panneau qui chevauche a un fond opaque. Ordre du code
égal à l'ordre de lecture. Transitions : le fond du bouton et le fondu d'arrivée de la photo,
coupées avec `prefers-reduced-motion: reduce`.

## Performance

Script facultatif de 2,4 ko. L'image est l'élément LCP en mobile : `fetchpriority="high"`, `width` et `height`
renseignés, et un `sizes="(min-width: 820px) 50vw, 100vw"` si elle a un `srcset`.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function HeroSplit({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const p = window.BQ.heroSplit.init(ref.current);
    return () => p.destroy();
  }, []);
  return <section ref={ref} className="bq-hero-split">{children}</section>;
}
```

Le script ne sert qu'aux photos (point d'intérêt, fondu, échec) ; sans photo, copier le balisage en
JSX et importer le CSS suffit. Avec `next/image`, garder le cadre et passer `fill` et `sizes` à
l'image : le cadre réserve le format.

Avec `next/image`, utiliser `fill`
sur grand écran ne convient pas au mode mobile ; préférer `width` / `height` et
`className="bq-hero-split__image"`.
