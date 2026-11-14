# Abstraits de matière

## Ce que ça fait

Heros et visuels de section pour studios, tech créative, mode, produits premium. Poser le texte dans l'espace vide ; fonctionne aussi en fond flouté sous du verre dépoli.

## Intégration

```html
<img src="verre-irise.png" alt="" width="2048" height="2048" loading="lazy" decoding="async">
```

Convertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt abstrait`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `verre-irise.png` | nano_banana_pro | Soft waves of iridescent glass sheets overlapping, pearl white with faint rainbow edges. |
| `chrome-plis.png` | nano_banana_pro | Large folded sheets of polished chrome bending like fabric, reflections of a soft grey studio. |
| `prisme-lumiere.png` | nano_banana_pro | A clear glass prism splitting a beam of light into a soft rainbow across a pale surface. |
| `formes-gelatine.png` | nano_banana_pro | Translucent soft jelly shapes in pastel colours stacked and balanced, subsurface glow. |
| `dunes-abstraites.png` | nano_banana_pro | Abstract smooth sand dunes in muted terracotta, long soft shadows, minimal. |
| `perles-flottantes.png` | nano_banana_pro | Glossy pearls and small glass spheres floating at different depths, soft pastel background, shallow depth of field. |
| `fluide-holographique.png` | nano_banana_pro | Holographic liquid ribbon flowing in space, chrome and lilac reflections, dark background. |
| `arche-pastel.png` | nano_banana_pro | Minimal pastel arches and steps in soft clay material, sunlight casting long shadows, dreamlike architecture study. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
