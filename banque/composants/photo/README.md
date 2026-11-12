# Cadre photo

## Ce que ça fait

Pose une vraie photo dans un cadre au ratio réservé, recadrée sur son point d'intérêt, avec une
teinte d'attente, un fondu court au chargement et un crédit. Mesure le ton de la zone où se pose
un texte (clair ou sombre) pour que le voile et la couleur du texte s'adaptent à chaque photo.

C'est la brique de base du contrat photo (`banque/CONVENTIONS.md`) : les autres pièces s'en
inspirent, et peuvent l'utiliser telle quelle autour de leurs images.

## Quand s'en servir / quand l'éviter

- Oui : toute photo de client dans une grille, une carte, un hero, une galerie ; dès qu'un titre
  se pose sur une photo dont on ne connaît pas d'avance la luminosité (photos envoyées par le client,
  photos qui changeront).
- Non : un logo ou une icône (pas besoin de cadrage), une image décorative en CSS pure.

## Intégration

```html
<link rel="stylesheet" href="photo.css">
<script src="photo.js" defer></script>

<figure class="bq-photo" data-bq-photo data-bq-photo-ratio="16 / 9" data-bq-point="62% 40%">
  <img src="atelier-1280.jpg"
       srcset="atelier-640.jpg 640w, atelier-1280.jpg 1280w, atelier-1920.jpg 1920w"
       sizes="(min-width: 900px) 60vw, 100vw"
       width="1920" height="1280" alt="Pain de mousse sur les tréteaux de l'atelier"
       loading="lazy" decoding="async">
  <figcaption class="bq-photo__legende">Photo : Prénom Nom</figcaption>
</figure>
```

Texte posé sur la photo :

```html
<figure class="bq-photo" data-bq-photo data-bq-photo-ratio="4 / 5" data-bq-photo-zone="bas">
  <img src="planche.jpg" width="1200" height="1500" alt="…" loading="lazy" decoding="async">
  <figcaption class="bq-photo__texte"><h3>Le shape</h3><p>Réglé à la main.</p></figcaption>
</figure>
```

Avec `<picture>` (AVIF, recadrage mobile) : mettre le `<picture>` à la place de l'`<img>`, la
pièce cible l'image intérieure.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-photo-ratio` ou `--bq-photo-ratio` | `auto` | ratio réservé du cadre (`16 / 9`, `4 / 5`, `1`) |
| `data-bq-point` (sur le cadre ou l'image) | `50% 50%` | point d'intérêt, gardé à l'écran au recadrage |
| `data-bq-photo-teinte` ou `--bq-photo-teinte` | `--c-surface-2` | couleur pendant le chargement et en cas d'échec |
| `data-bq-photo-flou="data:image/…"` | aucun | miniature floue affichée sous la photo pendant son chargement |
| `data-bq-photo-zone` | `bas` | zone mesurée : `bas`, `haut`, `centre`, `gauche`, `droite`, `bas-gauche`, `bas-droite`, `haut-gauche`, `tout`, ou `x y l h` en % |
| `data-bq-photo-ton="non"` | mesure active | coupe la mesure (photo sans texte posé dessus) |
| `data-bq-photo-cible="parent"` ou `"#id"` | le cadre | élément qui reçoit aussi `data-bq-ton` et `--bq-photo-dominante` (une section entière, par exemple) |
| `--bq-photo-voile` | `0.62` | opacité du voile sous `.bq-photo__texte` |
| `--bq-photo-ajustement` | `cover` | `contain` pour un produit détouré à ne jamais couper |
| `--bq-photo-rayon` | `0` | arrondi du cadre |
| `--bq-photo-fondu` | `var(--d-lent)` | durée du fondu au chargement |

Ce que le script pose, à réutiliser dans vos styles :

- `data-bq-ton="clair|sombre"` sur le cadre (et la cible) ;
- `--bq-photo-dominante` : couleur moyenne de la zone, utile pour teinter un fond de section
  assorti à la photo (`background: color-mix(in oklab, var(--bq-photo-dominante) 18%, var(--c-fond))`) ;
- `--bq-photo-luminance` (0 à 1).

`BQ.photo.mesurer(img, "bas")` renvoie `{ luminance, dominante, ton }` pour n'importe quelle
image déjà chargée, ou `null` si elle vient d'une autre origine sans CORS.

## Variantes

- `bq-photo--texte-sombre` : sur photo claire, texte sombre et voile clair au lieu d'un voile noir.
- `bq-photo--credit-dedans` : crédit posé dans l'angle bas droit de la photo.

## Accessibilité et mouvement réduit

L'`alt` décrit ce que la photo montre **pour ce site** (« Pain de mousse sur les tréteaux de
l'atelier »), jamais « image » ni le nom du fichier ; `alt=""` si elle est purement décorative.
Le voile est calculé pour tenir 4,5:1 avec un texte clair, renforcé quand la zone est claire.
En mouvement réduit, pas de fondu. Sans JS, la photo s'affiche normalement, cadrée au centre.

## Performance

Toujours `width` et `height` (ou un ratio) : zéro décalage de mise en page. `loading="lazy"` hors
du premier écran, `fetchpriority="high"` sur la photo du hero. La mesure lit une vignette de 48 x 48
pixels une fois par chargement : coût négligeable. Préparer les tailles en AVIF ou WebP avant
(squoosh.app ou l'optimisation d'images du framework, par exemple `next/image`).

La mesure du ton ne marche pas pour une image d'une autre origine sans en-têtes CORS, ni en
`file://` (double-clic sur la démo) : le navigateur interdit la lecture des pixels. Elle marche sur
le site servi en http et avec les photos choisies par « Mes photos ».

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";
import Image from "next/image";

export function Photo({ src, alt, ratio = "16 / 9", point = "50% 50%", children }) {
  const ref = useRef(null);
  useEffect(() => {
    const r = window.BQ.photo.init(ref.current);
    return () => r.destroy();
  }, [src]);
  return (
    <figure ref={ref} className="bq-photo" data-bq-photo data-bq-photo-ratio={ratio} data-bq-point={point}>
      <Image src={src} alt={alt} fill sizes="(min-width: 900px) 50vw, 100vw" />
      {children}
    </figure>
  );
}
```

Avec `next/image` en `fill`, l'image est en position absolue : le cadre garde son ratio grâce à
`data-bq-photo-ratio`.
