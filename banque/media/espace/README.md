# Espace et cosmos

## Ce que ça fait

Heros de sites tech, science, musique, événements nocturnes. Préférer le fond noir pour poser du texte clair ; recadrer en object-position sur l'astre.

## Intégration

```html
<img src="nebuleuse-rose.png" alt="" width="2048" height="2048" loading="lazy" decoding="async">
```

Convertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt espace`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `nebuleuse-rose.png` | nano_banana_pro | A soft pink and violet nebula with dense star fields, deep space. |
| `planete-jardin.png` | nano_banana_pro | A tiny planet covered in gardens and trees floating in space, soft sunlight on one side. |
| `eclipse-anneau.png` | nano_banana_pro | A total solar eclipse, thin bright ring of light around a black disc, faint corona, black sky. |
| `lune-surface.png` | nano_banana_pro | The grey surface of the moon with craters in the foreground and a blue planet rising on the horizon. |
| `galaxie-spirale.png` | nano_banana_pro | A spiral galaxy seen at an angle, glowing core, dust lanes, deep black space. |
| `anneaux-planete.png` | nano_banana_pro | Close view of a giant planet's rings stretching across the frame, a small moon casting a shadow. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
