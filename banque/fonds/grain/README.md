# Grain photographique

## Ce que ça fait

Pose un grain de pellicule en surimpression sur une vraie photo, une section ou la page entière.
Le bruit est un SVG `feTurbulence` encodé en data-URI dans le CSS : aucun fichier image, aucun
script.

## Quand s'en servir / quand l'éviter

- Oui : donner une matière commune à des photos de clients de sources différentes (téléphone,
  reflex, banque d'images) ; casser l'aspect trop lisse d'une photo retouchée, d'un aplat ou d'un
  dégradé ; masquer le banding d'un dégradé.
- Non : sur une page dense en petit texte (le grain fatigue au-delà de 0,3 d'opacité), par-dessus
  une vidéo en plein écran avec fusion `overlay` (coûteux), ou pour « faire premium » sans raison.

## Intégration

```html
<link rel="stylesheet" href="grain.css">

<!-- Sur une photo : hero avec texte -->
<section class="bq-grain bq-grain--pellicule">
  <img class="bq-grain__photo" src="cote-1280.jpg"
       srcset="cote-640.jpg 640w, cote-1280.jpg 1280w, cote-1920.jpg 1920w" sizes="100vw"
       width="1920" height="1280" alt="La côte vue depuis la dune"
       style="--bq-grain-point: 50% 55%" fetchpriority="high" decoding="async">
  <h1>…</h1>
</section>

<!-- Sur une photo : visuel seul, au ratio réservé -->
<figure class="bq-grain bq-grain--pellicule" style="--bq-grain-ratio: 4 / 5">
  <img class="bq-grain__photo" src="planche.jpg" width="1200" height="1500" alt="…"
       loading="lazy" decoding="async">
</figure>

<!-- Sur un aplat, ou sur toute la page -->
<section class="bq-grain">…</section>
<body class="bq-grain bq-grain--page">
```

L'hôte passe en `position: relative; isolation: isolate`. Le grain ne capte aucun clic.

`bq-grain__photo` se pose sur la vraie `<img>` (seule ou dans un `<picture>`) : elle remplit
l'hôte en `object-fit: cover`, sous le contenu et sous le grain. Le point d'intérêt se donne en
variable (`--bq-grain-point`), la pièce étant en CSS pur : elle ne lit pas `data-bq-point`. Posée
dans un cadre `BQ.photo` (`composants/photo`), elle reprend son `--bq-photo-point`, et c'est ce
cadre qui gère alors le fondu et l'image introuvable. Seule, l'image porte une teinte d'attente
(`--bq-grain-attente`) visible pendant le chargement. Aucun pixel n'est lu : pas de contrainte
CORS, et tout marche en `file://`.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-grain-opacite` | `0.22` (`0.5` en pellicule) | intensité du grain |
| `--bq-grain-taille` | `300px` | côté de la tuile : plus grand, grain plus gros |
| `--bq-grain-fusion` | `normal` (`overlay` en pellicule) | `multiply`, `overlay`, `soft-light`, `screen` |
| `--bq-grain-point` | `50% 50%` | point d'intérêt de la photo `bq-grain__photo` |
| `--bq-grain-ratio` | `auto` | ratio réservé de l'hôte quand il ne contient que la photo |
| `--bq-grain-attente` | `var(--c-surface-2)` | teinte de la photo pendant son chargement |
| `--bq-grain-cadence` | `0.8s` | durée d'un cycle de huit sauts (variante animée) |
| `--bq-grain-z` | `1` (`999` en mode page) | `-1` pour ne grainer que le fond, sous le contenu |

### Réglages conseillés selon la photo

| Photo | Classes et réglages |
|---|---|
| Exposition normale, claire ou moyenne | `bq-grain--pellicule` seul (overlay, `0.5`) ; monter à `0.7` pour un rendu argentique marqué |
| Très claire (ciel blanc, neige, studio) | grains sombres : `bq-grain` avec `--bq-grain-fusion: multiply; --bq-grain-opacite: 0.3` |
| Très sombre (nuit, carrosserie noire) | `bq-grain--clair` avec `--bq-grain-fusion: screen; --bq-grain-opacite: 0.25` : en overlay, un noir profond ne prend presque pas le grain |
| Portrait | `bq-grain--pellicule`, `--bq-grain-opacite: 0.35`, tuile de `380px` : grain plus gros et plus doux |

## Variantes

- `bq-grain--pellicule` : bruit gris neutre en fusion `overlay`. Il éclaircit autant qu'il fonce,
  donc il ne change pas l'exposition de la photo. C'est la variante à prendre sur une photo.
- `bq-grain--clair` : grains blancs, pour une surface sombre.
- `bq-grain--anime` : la tuile saute de place en `steps`, effet pellicule. Pose `overflow: hidden`
  sur l'hôte.
- `bq-grain--page` : sur `<body>`, grain fixe qui couvre la fenêtre.
- Grain sous le texte seulement : `style="--bq-grain-z: -1"`.

## Accessibilité et mouvement réduit

Le grain est décoratif (pseudo-élément, rien dans l'arbre d'accessibilité) ; la photo reste une
`<img>` avec son `alt`. Il réduit un peu le contraste : vérifier le AA du petit texte au-delà de
0,3. Le grain ne remplace pas le voile : un texte posé sur la photo a besoin de son propre fond
dégradé, comme dans la démo. Avec `prefers-reduced-motion: reduce`,
la variante animée reste fixe.

## Performance

Une tuile de 300 px rastérisée une fois puis répétée. La variante animée ne touche que
`transform`. Les fusions autres que `normal` forcent un calque de mélange sur toute la zone :
à éviter en mode page sur mobile, sans gêne sur un hero ou une figure.

## Avec React / Next.js

Aucun JS : importer `grain.css` dans le layout et poser la classe.

```jsx
export default function Layout({ children }) {
  return <body className="bq-grain bq-grain--page">{children}</body>;
}

// Sur une photo (import Image from "next/image") : en fill, il suffit de la classe.
export function PhotoGrainee({ src, alt }) {
  return (
    <figure className="bq-grain bq-grain--pellicule" style={{ "--bq-grain-ratio": "4 / 5" }}>
      <Image className="bq-grain__photo" src={src} alt={alt} fill sizes="50vw" />
    </figure>
  );
}
```
