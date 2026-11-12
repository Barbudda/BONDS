# Hero plein cadre

## Ce que ça fait

Affiche une vidéo ou une image sur tout l'écran, avec le titre, le chapeau et le bouton en bas à
gauche sur un voile dont l'opacité est calculée pour tenir le contraste AA sur n'importe quel
média. Un bouton permet d'arrêter le film ; il s'arrête seul si l'utilisateur a demandé moins
d'animations.

## Quand s'en servir / quand l'éviter

- Oui : quand le client a un vrai film d'ambiance de 10 à 20 secondes ou une photo forte (une
  sortie en mer, une salle de restaurant, un atelier en activité).
- Non : avec une vidéo de banque d'images, avec un film qui pèse plus de 3 ou 4 Mo, ou quand le
  message tient surtout dans le texte.

## Intégration

```html
<link rel="stylesheet" href="hero-plein-cadre.css">
<script src="hero-plein-cadre.js" defer></script>

<section class="bq-hero-cadre" data-bq-hero-cadre>
  <figure class="bq-hero-cadre__media">
    <video class="bq-hero-cadre__video" autoplay muted loop playsinline preload="metadata"
           poster="sortie-1920.jpg" data-bq-point="50% 40%"
           aria-label="Un voilier au près devant la côte">
      <source src="sortie.webm" type="video/webm">
      <source src="sortie.mp4" type="video/mp4">
    </video>
    <figcaption class="bq-hero-cadre__credit">Film : Prénom Nom</figcaption>
  </figure>
  <div class="bq-hero-cadre__contenu">
    <h1 class="bq-hero-cadre__titre">Larguez les amarres depuis Socoa</h1>
    <p class="bq-hero-cadre__chapeau">Deux phrases concrètes.</p>
    <a class="bq-hero-cadre__bouton" href="/flotte">Voir la flotte et les disponibilités</a>
  </div>
  <button class="bq-hero-cadre__pause" type="button" hidden>
    <svg class="bq-hero-cadre__pause-arret" viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 3.5v9M10.5 3.5v9"/></svg>
    <svg class="bq-hero-cadre__pause-lecture" viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5l7 4.5-7 4.5z"/></svg>
    <span class="bq-hero-cadre__pause-texte">Mettre le film en pause</span>
  </button>
</section>
```

Variante photo seule : une image à la place de la vidéo, et pas de bouton pause. Le script reste
utile (point d'intérêt, fondu, voile adapté).

```html
<figure class="bq-hero-cadre__media">
  <img class="bq-hero-cadre__image" src="baie-1280.jpg"
       srcset="baie-768.jpg 768w, baie-1280.jpg 1280w, baie-1920.jpg 1920w, baie-2560.jpg 2560w"
       sizes="100vw" width="2560" height="1440" alt="La baie de Socoa, mer formée sous un ciel clair"
       data-bq-point="50% 60%" fetchpriority="high" decoding="async">
  <figcaption class="bq-hero-cadre__credit">Photo : Prénom Nom</figcaption>
</figure>
```

Un `<picture>` avec un recadrage vertical pour le mobile (`<source media="(max-width: 600px)" …>`)
se met à la place de l'`<img>` : la classe reste sur l'image intérieure. `__media` peut rester un
`<div>` s'il n'y a pas de crédit.

### Avec vos photos

- **Format.** Le média remplit tout le hero, en `cover` : en bureau c'est une bande horizontale
  (1280 x 800), en mobile une bande verticale (375 x 760) qui ne garde que le tiers central d'une
  photo paysage. Prévoir un poster ou une photo dont le sujet tient dans ce tiers, ou un
  `<picture>` avec un recadrage vertical.
- **Point d'intérêt.** `data-bq-point="50% 40%"` sur la vidéo ou l'image (ou
  `--bq-hero-cadre-cadrage` sans script). Le texte occupe le bas à gauche : viser un sujet en
  haut ou à droite.
- **Voile.** Par défaut 72 %, calculé pour une photo blanche : le texte tient 4,5:1 quoi qu'on
  mette dessous. Si la pièce `photo` est chargée sur la page (`<script src="photo.js" defer>`),
  le script mesure la zone sous le texte et pose `data-bq-ton="clair|sombre"` sur le hero : sur une
  photo sombre le voile descend à 50 % (`--bq-hero-cadre-voile-leger`) et laisse voir l'image ;
  sur une photo claire il reste à 72 %. Avec une vidéo, c'est le poster qui est mesuré. La mesure
  est une moyenne : un reflet très clair au milieu d'une photo sombre se voit sous le titre, dans
  ce cas forcer le voile (`--bq-hero-cadre-voile-leger: 72%`).
- **Sans mesure** (pas de `photo.js`, photos d'un autre domaine sans CORS, ouverture en
  `file://`) : voile par défaut, toujours lisible.
- **Crédit.** `figcaption.bq-hero-cadre__credit`, en haut à droite, sur sa propre plaque sombre.
- **Photo absente.** La teinte `--bq-hero-cadre-attente` reste, le texte garde son voile.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-hero-cadre-scrim` | `72%` | opacité du voile sous le texte |
| `--bq-hero-cadre-voile` | aucun | autre nom de `-scrim`, prioritaire s'il est posé |
| `--bq-hero-cadre-voile-leger` | `50%` | opacité du voile quand la photo est mesurée sombre sous le texte |
| `data-bq-point` (sur la vidéo ou l'image) | `50% 50%` | point d'intérêt, prioritaire sur `-cadrage` |
| `--bq-hero-cadre-ratio` | `auto` | format imposé au hero (`21 / 9`), avec `--bq-hero-cadre-hauteur: 0px` |
| `--bq-hero-cadre-attente` | `var(--c-surface-2)` | teinte avant l'arrivée du média, et s'il manque |
| `data-bq-hero-cadre-zone` | zone du texte | zone mesurée : `bas`, `bas-gauche`, `tout` ou `x y l h` en % |
| `BQ.heroCadre.init(el, { ton: false })` | mesure active | coupe la mesure du ton |
| `--bq-hero-cadre-teinte` | `var(--c-texte)` | couleur du voile |
| `--bq-hero-cadre-encre` | `var(--c-fond)` | couleur du texte posé sur le voile |
| `--bq-hero-cadre-fondu` | `var(--e-8)` = 104 px | hauteur du dégradé au-dessus du texte |
| `--bq-hero-cadre-hauteur` | `min(100svh, 920px)` | hauteur minimale du hero |
| `--bq-hero-cadre-cadrage` | `50% 50%` | `object-position` du média |
| `--bq-hero-cadre-taille` | `var(--t-3xl)` | corps du titre |
| `data-bq-hero-cadre-pause` / `-lecture` | « Mettre le film en pause » / « Relancer le film » | libellés du bouton |

**D'où vient 72 %.** Le texte prend `--c-fond`, le voile `--c-texte`. Pire cas : une image
blanche dessous. Pour garder 4,5:1 avec le thème par défaut, le mélange voile + blanc doit rester
sous une luminance de 0,15, ce qui demande au moins 65 % d'opacité ; 72 % laisse une marge. Si le
poster est sombre partout sous le texte, on peut descendre vers 45 %, à condition de mesurer le
contraste sur l'image la plus claire du film. Avec un thème sombre, le couple s'inverse tout seul
(voile clair, texte foncé).

## Variantes

- `bq-hero-cadre--court` : 70 % de la hauteur d'écran, pour une page intérieure.
- `bq-hero-cadre--voile` : voile uniforme sur tout le cadre au lieu d'une bande basse.

## Accessibilité et mouvement réduit

Le bouton pause est un vrai `<button>` de 44 px, au libellé visible qui change avec l'état
(critère WCAG 2.2.2 : tout mouvement de plus de cinq secondes doit pouvoir s'arrêter). Avec
`prefers-reduced-motion: reduce`, le film démarre en pause sur son poster et le bouton propose de
le lancer. Sans JS, le bouton reste caché et la vidéo tourne en boucle : garder un film lent.
Sans film (photo seule, ou vidéo sans source), le bouton reste caché : il n'y a rien à arrêter.
Le fondu d'arrivée de la photo est coupé en mouvement réduit.
La vidéo est muette et décorative ; ce qu'elle montre d'utile est dit dans le texte.

## Performance

Le poster est l'élément LCP : le servir en AVIF aux dimensions du cadre. `preload="metadata"`
évite de télécharger le film avant l'affichage. Le film se met en pause quand le hero sort de
l'écran (IntersectionObserver), aucun écouteur de scroll. La mesure du ton lit une vignette de
48 pixels de côté, une fois par chargement et après un redimensionnement.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function HeroCadre({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const h = window.BQ.heroCadre.init(ref.current);
    return () => h.destroy();
  }, []);
  return <section ref={ref} className="bq-hero-cadre" data-bq-hero-cadre>{children}</section>;
}
```

En JSX, les attributs de la vidéo s'écrivent `autoPlay muted loop playsInline`.
