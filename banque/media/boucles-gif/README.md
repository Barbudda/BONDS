# Petites boucles GIF

## Ce que ça fait

Micro-illustrations animées pour une page 404, un état vide ou une confirmation. Préférer une vidéo courte en production si le poids dépasse 300 ko.

## Intégration

```html
<img src="succes-gif.gif" alt="" width="2048" height="2048" loading="lazy" decoding="async">
```

Convertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt boucles-gif`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `succes-gif.gif` | gpt_image_2_6 | A hand-drawn checkmark drawing itself inside a circle in a loop, flat two-colour illustration, dark green on cream, simple. |
| `vide-gif.gif` | gpt_image_2_6 | An empty paper bag gently swaying in a loop, flat two-colour illustration, dark ink on off-white, simple. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
