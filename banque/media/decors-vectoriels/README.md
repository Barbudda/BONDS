# Décors vectoriels

## Ce que ça fait

Décors SVG à recolorer avec les variables de la palette (fill: var(--bq-...)) et à animer en code : plans séparés pour motion/parallaxe, formes à faire flotter avec motion/flottants. Nettoyer avec SVGOMG avant production et vérifier qu'aucun script n'est présent.

## Intégration

```html
<img src="montagnes-plans.svg" alt="" width="2048" height="2048" loading="lazy" decoding="async">
```

Convertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt decors-vectoriels`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `montagnes-plans.svg` | gpt_image_2_6 | Five layered mountain ranges seen from the front, each range a separate flat silhouette from light to dark, a round sun behind, landscape panorama for a parallax hero. |
| `ile-flottante-plate.svg` | gpt_image_2_6 | A floating island with a few round trees and a small waterfall, rocks hanging underneath, a couple of flat clouds around it. |
| `nuages-plats.svg` | gpt_image_2_6 | A set of eight separate flat cloud shapes of different sizes arranged on a grid, soft rounded outlines. |
| `planetes-plates.svg` | gpt_image_2_6 | A set of six separate flat planets and moons, one with rings, one with craters, one striped, arranged on a grid. |
| `feuillages-cadre.svg` | gpt_image_2_6 | Lush botanical leaves and fronds framing the left and right edges of the image, empty centre for text. |
| `formes-organiques.svg` | gpt_image_2_6 | A set of nine separate soft organic blob shapes and pebbles, Memphis-inspired, arranged on a grid. |
| `arches-soleil.svg` | gpt_image_2_6 | Minimal architecture of pastel arches and stairs under a big round sun, Mediterranean calm. |
| `vagues-plans.svg` | gpt_image_2_6 | Four stacked layers of stylised ocean waves from horizon to foreground, each layer a separate shape, a small moon above. |
| `constellations.svg` | gpt_image_2_6 | A night sky with five line-drawn constellations, small star dots and a crescent moon, thin even strokes. |
| `jardin-zen.svg` | gpt_image_2_6 | A zen garden seen from the side: raked sand lines, three stones, a small bonsai, a round paper lantern. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
