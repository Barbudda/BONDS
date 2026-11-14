# Vecteurs (SVG)

## Ce que ça fait

Ornements et motifs vectoriels. Toujours relire et nettoyer le SVG (SVGOMG), remplacer les couleurs par currentColor.

## Intégration

```html
<img src="vagues-lignes.svg" alt="" width="2048" height="2048" loading="lazy" decoding="async">
```

Convertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt vecteurs`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `vagues-lignes.svg` | gpt_image_2_6 | Minimal vector pattern of parallel wavy lines suggesting ocean swell, single colour dark ink on transparent, even stroke width, no fill, flat. |
| `rose-des-vents.svg` | gpt_image_2_6 | Minimal line art compass rose, single colour, thin even strokes, nautical, flat vector, no text. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
