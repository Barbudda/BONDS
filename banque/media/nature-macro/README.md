# Macros de nature vivante

## Ce que ça fait

Fonds de section sous des cartes de données en verre dépoli (backdrop-filter), heros calmes pour sites nature, climat, bien-être. Profondeur de champ courte : le texte se pose dans le flou.

## Intégration

```html
<img src="prairie-rosee.png" alt="" width="2048" height="2048" loading="lazy" decoding="async">
```

Convertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt nature-macro`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `prairie-rosee.png` | nano_banana_pro | Macro at ground level in a meadow at dawn, small white flowers among dewy grass blades, shallow depth of field, cool green tones. |
| `mousse-gouttes.png` | nano_banana_pro | Extreme macro of bright green moss with water droplets, soft diffuse light, shallow depth of field. |
| `fougeres-contre-jour.png` | nano_banana_pro | Young fern fronds unfolding, backlit by soft morning sun, shallow depth of field, dark background. |
| `eau-ondes.png` | nano_banana_pro | Top-down macro of a dark pond surface with slow concentric ripples and a floating leaf. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
