# Mondes illustrés

## Ce que ça fait

Direction artistique peinte pour marques douces, édition, enfance, culture. Se marie avec fonds/papier et fonds/grain.

## Intégration

```html
<img src="collines-village.png" alt="" width="2048" height="2048" loading="lazy" decoding="async">
```

Convertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt mondes-illustres`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `collines-village.png` | nano_banana_pro | Rolling green hills with a tiny village of white houses and a winding path, big soft clouds. |
| `ile-illustree.png` | nano_banana_pro | A floating island with a small house and a tree drifting above pastel clouds. |
| `lac-lanternes.png` | nano_banana_pro | A night lake with floating paper lanterns and their reflections, distant mountains. |
| `caravane-dunes.png` | nano_banana_pro | A small caravan crossing dunes at dusk under a huge amber sky. |
| `foret-kelp.png` | nano_banana_pro | Underwater kelp forest with rays of light from the surface, small fish shapes. |
| `chemin-automne.png` | nano_banana_pro | A forest path in autumn with orange and ochre trees and falling leaves. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
