# Textures sans raccord

## Ce que ça fait

Fonds de section, cartes, surimpressions en multiply. Répéter en background-repeat ou poser en cover.

## Intégration

```html
<img src="papier-coton.png" alt="" width="2048" height="2048" loading="lazy" decoding="async">
```

Convertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt textures`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `papier-coton.png` | nano_banana_pro | Seamless tileable texture, top-down macro of warm off-white cotton rag paper, visible soft fibres and gentle deckled grain, perfectly flat even diffuse daylight, no shadows, no vignette, no folds, edges tile seamlessly. |
| `lin-brut.png` | nano_banana_pro | Seamless tileable texture, top-down view of natural undyed linen fabric, slub weave clearly visible, oatmeal colour, flat even diffuse light, no wrinkles, no vignette, tiles seamlessly. |
| `papier-kraft.png` | nano_banana_pro | Seamless tileable texture, brown kraft paper top-down, visible fibres and slight mottling, flat even light, no creases, tiles seamlessly. |
| `liege.png` | nano_banana_pro | Seamless tileable texture, natural cork board top-down, fine granules, warm tan, flat even light, tiles seamlessly. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
