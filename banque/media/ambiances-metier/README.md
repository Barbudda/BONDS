# Ambiances métier

## Ce que ça fait

Maquettes et prototypes pour présenter une direction à un client. À remplacer par ses vraies photos avant mise en ligne, ou à créditer « image générée » (docs/PAS-IA.md).

## Intégration

```html
<img src="detailing-capot.png" alt="" width="2048" height="2048" loading="lazy" decoding="async">
```

Convertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt ambiances-metier`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `detailing-capot.png` | nano_banana_pro | Black sports car bonnet in a dark detailing studio, long rectangular softbox reflection perfectly mirrored on the flawless paint, foam residue drying on one side, premium and quiet, no brand. |
| `table-terroir.png` | nano_banana_pro | Rustic restaurant table with a stonewashed linen cloth, a ceramic plate of roasted quince with honey, a glass of white wine, crumbs of bread, late lunch sunlight, top three-quarter view. |
| `detailing-detail.png` | nano_banana_pro | Close-up of a dual action polisher pad resting on a perfectly glossy dark blue car wing, reflections of studio lights, no people. |
| `detailing-jantes.png` | nano_banana_pro | Close-up of a clean alloy wheel with water beads after washing, dark background, studio light, no brand. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
