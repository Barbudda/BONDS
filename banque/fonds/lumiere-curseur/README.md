# Lumière au curseur

## Ce que ça fait

Pose un halo de lumière très doux sur une surface à grain ou sur une vraie photo, et le fait
suivre la souris avec un peu d'inertie. Sur une photo, tout est dans la pénombre sauf sous la
lampe, où elle retrouve sa lumière. Le halo est un `radial-gradient` CSS dont le centre dépend de deux variables que
le script met à jour ; quand la souris sort, il retourne à sa place de repos.

## Quand s'en servir / quand l'éviter

- Oui : hero ou bandeau d'un atelier de detailing, d'un carrossier, d'un bijoutier, d'un studio
  photo : partout où l'on parle de surface, de reflet, d'éclairage.
- Non : sur toute une page (une seule surface éclairée suffit), sur une grille de cartes où
  chaque carte aurait son halo, ou avec une couleur de halo saturée.

## Intégration

```html
<link rel="stylesheet" href="lumiere-curseur.css">
<script src="lumiere-curseur.js" defer></script>

<!-- Sans photo -->
<section data-bq-lumiere>
  <h1>…</h1>
</section>

<!-- Sur une photo -->
<section data-bq-lumiere="photo" style="color: #f1eee8;">
  <img class="bq-lumiere__photo" src="coupe-1280.jpg"
       srcset="coupe-640.jpg 640w, coupe-1280.jpg 1280w, coupe-1920.jpg 1920w" sizes="100vw"
       width="1920" height="1280" alt="Le coupé sous les néons de l'atelier, après polissage"
       data-bq-point="50% 55%" fetchpriority="high" decoding="async">
  <h1>…</h1>
</section>
```

Sur photo, l'image porte la classe `bq-lumiere__photo` et reste un enfant direct de la surface
(ou d'un `<picture>` enfant direct) : elle la remplit en `object-fit: cover`, sous le contenu.
Une pénombre la recouvre, percée d'un trou qui suit le halo ; le halo s'y fond en plus en
`mix-blend-mode`. Rien ne lit les pixels : **aucune contrainte CORS**, et la variante marche en
`file://`. Le script reprend `data-bq-point` et retire la photo si elle est introuvable (il reste
la surface et son halo). Sans JS, la lampe reste à sa place de repos sur la photo, cadrée au
centre.

L'attribut se pose sur la surface elle-même (pas sur un calque à part) : elle passe en
`position: relative; isolation: isolate` et reçoit sa couleur de fond. Le halo et le grain sont
sur son pseudo-élément `::before`, sous le contenu.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-lumiere-surface` | `var(--c-surface-2)` | couleur de la surface |
| `--bq-lumiere-couleur` | `var(--c-fond)` | couleur du halo (plus claire que la surface) |
| `--bq-lumiere-rayon` | `420px` | rayon du halo |
| `--bq-lumiere-force` | `90%` | intensité au centre |
| `--bq-lumiere-grain` | `280px` | côté de la tuile de grain |
| `--bq-lumiere-texture` | grain SVG intégré | `none` ou une autre image de texture |
| `--bq-lumiere-x`, `--bq-lumiere-y` | `30%`, `25%` | place du halo sans JS (le script les écrit en pixels) |
| `data-bq-lumiere-inertie` (option `inertie`) | `0.12` | de `0.02` (très lent) à `1` (collé au curseur) |
| `data-bq-lumiere-repos-x` (option `reposX`) | `30` | place de repos, en % de la largeur |
| `data-bq-lumiere-repos-y` (option `reposY`) | `25` | place de repos, en % de la hauteur |

Sur une photo (`data-bq-lumiere="photo"`) :

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-lumiere-penombre` | `0.5` | obscurité autour de la lampe, de `0` (aucune) à `0.9` |
| `--bq-lumiere-fusion` | `soft-light` | fusion du halo sur la photo : `soft-light`, `overlay`, `screen` |
| `--bq-lumiere-intensite` | `0.8` | opacité du halo fondu sur la photo |
| `--bq-lumiere-couleur` | `#fff1d6` | couleur du halo (blanc chaud) |
| `data-bq-point` (sur l'image ou la surface) | `50% 50%` | point d'intérêt gardé au recadrage |
| `--bq-lumiere-voile` | `0.5` | opacité du voile sous le texte, `0` pour l'enlever |
| `--bq-lumiere-voile-sens`, `--bq-lumiere-voile-fin` | `to top`, `70%` | direction et étendue du voile |

### Réglages conseillés selon la photo

| Photo | Réglages |
|---|---|
| Sombre (carrosserie, atelier de nuit) | `--bq-lumiere-penombre: 0.4`, fusion `overlay` : la lampe fait briller les reflets |
| Moyenne | défauts : pénombre `0.5`, `soft-light` |
| Claire (étal, intérieur blanc) | `--bq-lumiere-penombre: 0.6`, `--bq-lumiere-intensite: 0.5` : il faut plus d'ombre pour que la lampe se voie |
| Texte long posé dessus | `--bq-lumiere-voile: 0.7`, place de repos de la lampe à l'opposé du texte |

`screen` voile la photo d'un brouillard clair : à garder pour une photo très sombre.

Garder `--bq-lumiere-x` / `-y` et `repos-x` / `repos-y` sur les mêmes valeurs : le halo part de
là où le CSS l'avait posé.

## Variantes

- `data-bq-lumiere="sombre"` : grain clair pour une surface foncée. Donner alors
  `--bq-lumiere-surface: #17191b; --bq-lumiere-couleur: #5a646c;`.
- Lampe d'inspection : `--bq-lumiere-rayon: 240px; --bq-lumiere-force: 100%`, inertie `0.3`.
- Sans grain : `--bq-lumiere-texture: none`.
- `data-bq-lumiere="photo"` : la lampe sur une vraie photo (voir plus haut).

## Accessibilité et mouvement réduit

Le halo est décoratif et ne capte aucun clic ; sur photo, l'`<img>` garde son `alt`. Avec `prefers-reduced-motion: reduce`, au tactile
ou sans JS, il ne suit rien : il reste à sa place de repos, la surface garde le même aspect.
Vérifier le contraste du texte sur la couleur du halo comme sur la surface : le halo passe sous
le texte.

## Performance

Changer le centre d'un dégradé force une repeinture du pseudo-élément : c'est le prix du halo en
CSS pur, acceptable pour une seule surface. Sur photo, deux calques sont repeints (halo et
pénombre) et le halo demande un calque de mélange : une seule surface de ce type par page. La boucle rAF ne tourne que pendant que le halo se
déplace et s'arrête dès qu'il a rejoint sa cible. La géométrie est lue une fois par image, avant
l'écriture des variables. Éviter sur une surface de plus d'un écran de haut.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function SurfaceEclairee({ children, ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    const l = window.BQ.lumiere.init(ref.current);
    return () => l.destroy();
  }, []);
  return <section ref={ref} data-bq-lumiere {...props}>{children}</section>;
}
```

Charger `lumiere-curseur.js` une fois (`<Script src strategy="afterInteractive">` ou copie dans
`public/`), ou transformer l'IIFE en module en exportant `init`.
