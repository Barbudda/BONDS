# Panoramas pour bandeaux larges

## Ce que ça fait

Bandeaux 21:9 de haut de page ou de séparation entre sections, en object-fit: cover avec object-position réglé. Côte basque, Atlantique, campagne.

## Intégration

```html
<img src="falaises-flysch.png" alt="" width="2048" height="2048" loading="lazy" decoding="async">
```

Convertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt paysages`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `falaises-flysch.png` | nano_banana_pro | Panoramic view of layered flysch cliffs on the Basque coast at low tide, rock strata lines leading into the sea, soft evening light. |
| `plage-aube.png` | nano_banana_pro | Panoramic empty Atlantic beach at dawn, long gentle waves, wet sand mirror, pastel sky. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
