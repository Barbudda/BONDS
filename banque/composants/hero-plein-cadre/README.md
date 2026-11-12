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
  <div class="bq-hero-cadre__media">
    <video class="bq-hero-cadre__video" autoplay muted loop playsinline
           poster="sortie.avif" preload="metadata" aria-label="Un voilier au près devant la côte">
      <source src="sortie.webm" type="video/webm">
      <source src="sortie.mp4" type="video/mp4">
    </video>
  </div>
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

Pour une image fixe : remplacer la vidéo par `<img class="bq-hero-cadre__image" …>` et retirer le
bouton pause et le script.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-hero-cadre-scrim` | `72%` | opacité du voile sous le texte |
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
La vidéo est muette et décorative ; ce qu'elle montre d'utile est dit dans le texte.

## Performance

Le poster est l'élément LCP : le servir en AVIF aux dimensions du cadre. `preload="metadata"`
évite de télécharger le film avant l'affichage. Le film se met en pause quand le hero sort de
l'écran (IntersectionObserver), aucun écouteur de scroll.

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
