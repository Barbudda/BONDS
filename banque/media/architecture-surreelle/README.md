# Architecture surréelle

## Ce que ça fait

Sites d'architectes, de mode, de galeries, de marques de bien-être : un lieu impossible et calme comme décor de hero.

## Intégration

```html
<img src="arches-flottantes.png" alt="" width="2048" height="2048" loading="lazy" decoding="async">
```

Convertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt architecture-surreelle`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `arches-flottantes.png` | nano_banana_pro | Terracotta arches floating above a still turquoise lake, perfect reflections, clear morning. |
| `piscine-nuages.png` | nano_banana_pro | An infinity pool on a rooftop above a sea of clouds, pale stone, sunrise. |
| `escaliers-impossibles.png` | nano_banana_pro | Impossible white staircases looping into each other in a bright courtyard, soft shadows. |
| `porte-ocean.png` | nano_banana_pro | A tall doorway standing in shallow ocean water at sunset, light pouring through it. |
| `salle-eau-miroir.png` | nano_banana_pro | A minimal concrete hall with a floor of still water reflecting columns and a skylight. |
| `maison-falaise.png` | nano_banana_pro | A minimal glass house cantilevered from a sea cliff in fog. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
