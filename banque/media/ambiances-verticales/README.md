# Ambiances verticales (mobile, stories)

## Ce que ça fait

Version portrait des heros pour le mobile (<picture> avec media) et les visuels réseaux sociaux.

## Intégration

```html
<img src="laiton-portrait.png" alt="" width="2048" height="2048" loading="lazy" decoding="async">
```

Convertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt ambiances-verticales`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `laiton-portrait.png` | nano_banana_pro | Vertical shot, brass ship cleat and a coiled white rope on a teak deck, soft sunset light, shallow depth of field, top third clean. |
| `atelier-portrait.png` | nano_banana_pro | Vertical shot, surfboards standing in a rack in a sunlit workshop, warm light, top third clean for text. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
