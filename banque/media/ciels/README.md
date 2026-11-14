# Ciels de fond

## Ce que ça fait

Le fond derrière les îles et spécimens détourés : ciel en cover, objets PNG en couches par-dessus (motion/flottants, motion/parallaxe). Un ciel clair et nuageux donne l'effet « planète vivante », un ciel nocturne l'effet galerie.

## Intégration

```html
<img src="ciel-cumulus-clair.png" alt="" width="2048" height="2048" loading="lazy" decoding="async">
```

Convertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt ciels`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `ciel-cumulus-clair.png` | nano_banana_pro | Bright soft overcast sky filled with large fluffy white and pale grey cumulus clouds, even luminous light, no horizon. |
| `ciel-bleu-cumulus.png` | nano_banana_pro | Deep blue sky with a few big sculpted white cumulus clouds, crisp midday light, no horizon. |
| `ciel-aube-pastel.png` | nano_banana_pro | Pastel dawn sky with soft pink, peach and lilac clouds, gentle gradient, no horizon. |
| `ciel-orage.png` | nano_banana_pro | Dramatic dark storm clouds with a break of warm light, moody, no horizon. |
| `ciel-nuit-voie-lactee.png` | nano_banana_pro | Clear night sky with the Milky Way and dense stars, deep navy to black, no horizon. |
| `ciel-au-dessus-nuages.png` | nano_banana_pro | View from above a flat sea of white clouds under a clear pale blue sky, soft sunlight. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
