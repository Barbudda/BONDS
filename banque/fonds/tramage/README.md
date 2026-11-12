# Tramage

## Ce que ça fait

Rend une vraie photo, ou à défaut un dégradé, un disque ou des bandes de houle, en deux couleurs
du thème avec une trame de Bayer 8 x 8 ou une diffusion d'Atkinson : l'aspect d'une impression
risographique ou d'un vieux journal. Un pixel de canvas par point de trame, agrandi sans lissage.

## Quand s'en servir / quand l'éviter

- Oui : hero d'un atelier, d'un shop, d'un événement, d'un portfolio graphique ; photo de client
  moyenne ou mal éclairée qu'on veut rendre graphique ; série de photos de sources différentes à
  unifier dans les deux couleurs du site.
- Non : photo de produit dont on doit voir la matière ou la couleur (planche, plat, carrosserie) ;
  sous un paragraphe posé dans la trame (illisible, voir plus bas) ; point de 1 px sur un écran à
  faible densité (scintillement) ; à côté d'un grain photo : deux textures se battent.

## Intégration

```html
<link rel="stylesheet" href="tramage.css">
<script src="tramage.js" defer></script>

<!-- Photo tramée en fond de section -->
<section style="position: relative; isolation: isolate;">
  <div data-bq-tramage>
    <img src="atelier-1280.jpg"
         srcset="atelier-640.jpg 640w, atelier-1280.jpg 1280w, atelier-1920.jpg 1920w"
         sizes="100vw" width="1920" height="1280"
         alt="Pains de mousse sur les tréteaux de l'atelier"
         data-bq-point="40% 60%" decoding="async">
  </div>
  <div class="aplat"><h1>…</h1></div>
</section>

<!-- Photo tramée dans le flux, au ratio réservé -->
<figure>
  <div data-bq-tramage class="bq-tramage--cadre" style="--bq-tramage-ratio: 4 / 5">
    <img src="planche.jpg" width="1200" height="1500" alt="…" loading="lazy" decoding="async">
  </div>
  <figcaption>Photo : Prénom Nom</figcaption>
</figure>

<!-- Sans photo : dégradé tramé -->
<div data-bq-tramage></div>
```

Dès que le conteneur contient une `<img>` (seule ou dans un `<picture>`), c'est elle qui est tramée.
Elle reste dans le DOM, rendue transparente : son `alt` est lu, et elle réapparaît telle quelle si
la trame ne peut pas être dessinée. `data-bq-tramage-image="photo.jpg"` fait la même chose sans
balise (image décorative, `alt` vide).

En fond, le conteneur se place en `position: absolute; inset: 0; z-index: -1` : le parent doit
porter `position: relative` et `isolation: isolate`. Avec `bq-tramage--cadre`, il reste dans le flux.

### Photos d'une autre origine et `file://`

La trame lit les pixels de la photo. Le navigateur l'interdit pour une image d'une autre origine
sans en-têtes CORS, et pour toute image en `file://` (double-clic sur la démo). Dans ces cas la
pièce renonce sans erreur et laisse la photo d'origine, cadrée pareil. Pour un CDN qui envoie
`Access-Control-Allow-Origin`, ajouter `crossorigin="anonymous"` sur l'`<img>`. Les photos servies
par le site lui-même et celles du bouton « Mes photos » marchent toujours.

## Réglages

Chaque réglage existe en attribut `data-bq-tramage-<nom>` (relu à chaud) et en option de
`BQ.tramage.init(el, { nom: valeur })`. L'attribut l'emporte.

Photo :

| Réglage | Défaut | Effet |
|---|---|---|
| `trame` | `bayer` | `bayer` (points ordonnés, risographie) ou `atkinson` (diffusion, photocopie) |
| `tons` | `2` | `3` ajoute l'accent du thème dans les valeurs moyennes |
| `point` | `3` | côté d'un point de trame en pixels CSS |
| `seuil` | `0.5` | plus haut, plus d'encre ; plus bas, plus de papier |
| `contraste` | `1.15` | contraste de la photo avant tramage |
| `niveaux` | `1` | niveaux automatiques (noir, blanc et exposition recalés), `0` pour les couper |
| `inverse` | absent | présent : négatif |
| `data-bq-point` (sur l'image ou le conteneur) | `50% 50%` | point d'intérêt gardé au recadrage |
| `--bq-tramage-ratio` (variante cadre) | `3 / 2` | ratio réservé |
| `papier` ou `--bq-tramage-papier` | `var(--c-fond)` | première couleur |
| `encre` ou `--bq-tramage-encre` | `var(--c-texte)` pour une photo | deuxième couleur |
| `milieu` ou `--bq-tramage-milieu` | `var(--c-accent)` | troisième couleur (`tons="3"`) |

Les ombres de la photo prennent toujours la plus sombre des couleurs : l'image reste positive
sur un thème clair comme sur un thème nuit.

Sans photo :

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-tramage` (ou option `forme`) | `degrade` | `degrade`, `soleil` ou `houle` |
| `angle` | `270` | direction du dégradé en degrés (270 : encre vers le bas) |
| `contraste` | `1` | raideur du passage du papier à l'encre |
| `biais` | `-0.3` | négatif, moins d'encre ; positif, plus d'encre |
| `relief` | `0.35` | part de bruit qui fait vivre la trame |
| `vitesse` | `1` | vitesse de l'évolution, `0` pour figer |
| `x`, `y`, `rayon` | `0.7`, `0.6`, `0.3` | centre et rayon du soleil |
| `instant` | `12` | moment affiché quand le mouvement est réduit |
| `encre` | `var(--c-accent)` | couleur de l'encre |

### Réglages conseillés selon la photo

| Photo | Réglages |
|---|---|
| Claire, peu contrastée (ciel, plage, intérieur blanc) | `seuil="0.58"`, `contraste="1.4"` |
| Sombre (atelier, nuit, carrosserie noire) | laisser `niveaux` actif, `seuil="0.42"`, trame `atkinson` |
| Portrait, visage | `atkinson`, `point="2"` : le grain fin garde les traits |
| Affiche, effet graphique | `bayer`, `point="5"`, `contraste="1.4"`, `encre="var(--c-accent)"` |

## Variantes

- `bq-tramage--cadre` : visuel dans le flux, ratio réglé par `--bq-tramage-ratio`.
- `data-bq-tramage-trame="atkinson"` : diffusion d'erreur, plus fine et plus photographique.
- `data-bq-tramage-tons="3"` : trois couleurs, l'accent dans les valeurs moyennes.
- `data-bq-tramage="soleil"` ou `"houle"` : formes procédurales, sans photo.

## Accessibilité et mouvement réduit

Le canvas est décoratif (`aria-hidden`) ; c'est l'`<img>` d'origine, conservée, qui porte le texte
alternatif. Une photo tramée est fixe : rien à réduire. Sans photo, `prefers-reduced-motion:
reduce` fige la trame sur une seule image. Sans JS, la photo s'affiche normalement (ou des
hachures CSS s'il n'y a pas de photo). Une photo introuvable laisse la couleur du papier.

Aucun texte ne tient dans une trame à 50 % : poser titres et paragraphes sur un aplat de la
couleur du papier (`background: var(--c-fond)` avec une marge intérieure), comme dans la démo.

## Performance

La photo est réduite à un pixel par point puis tramée une fois sur le processeur : environ
150 000 pixels pour un hero de 1440 x 900 en point de 3 px, quelques millisecondes. Le calcul est
refait au redimensionnement, au changement de photo et quand un attribut change, jamais en
continu. La densité de l'écran n'entre pas en jeu. Sans photo, le shader WebGL tourne en boucle,
suspendue hors écran et onglet caché. `destroy()` libère le canvas et les écouteurs.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function PhotoTramee({ src, alt, point = "50% 50%", ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    const t = window.BQ.tramage.init(ref.current);
    return () => t.destroy();
  }, [src]);
  return (
    <div ref={ref} data-bq-tramage className="bq-tramage--cadre" {...props}>
      <img src={src} alt={alt} data-bq-point={point} decoding="async" />
    </div>
  );
}
```

Avec `next/image`, l'image optimisée est servie par le site : ses pixels sont lisibles. Charger
`tramage.js` une fois (`<Script src strategy="afterInteractive">` ou copie dans `public/`), ou
transformer l'IIFE en module en exportant `init`.
