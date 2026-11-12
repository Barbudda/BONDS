# Lumière au curseur

## Ce que ça fait

Pose un halo de lumière très doux sur une surface à grain, et le fait suivre la souris avec un
peu d'inertie. Le halo est un `radial-gradient` CSS dont le centre dépend de deux variables que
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

<section data-bq-lumiere>
  <h1>…</h1>
</section>
```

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

Garder `--bq-lumiere-x` / `-y` et `repos-x` / `repos-y` sur les mêmes valeurs : le halo part de
là où le CSS l'avait posé.

## Variantes

- `data-bq-lumiere="sombre"` : grain clair pour une surface foncée. Donner alors
  `--bq-lumiere-surface: #17191b; --bq-lumiere-couleur: #5a646c;`.
- Lampe d'inspection : `--bq-lumiere-rayon: 240px; --bq-lumiere-force: 100%`, inertie `0.3`.
- Sans grain : `--bq-lumiere-texture: none`.

## Accessibilité et mouvement réduit

Le halo est décoratif et ne capte aucun clic. Avec `prefers-reduced-motion: reduce`, au tactile
ou sans JS, il ne suit rien : il reste à sa place de repos, la surface garde le même aspect.
Vérifier le contraste du texte sur la couleur du halo comme sur la surface : le halo passe sous
le texte.

## Performance

Changer le centre d'un dégradé force une repeinture du pseudo-élément : c'est le prix du halo en
CSS pur, acceptable pour une seule surface. La boucle rAF ne tourne que pendant que le halo se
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
