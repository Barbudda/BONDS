# Mondes oniriques verticaux

## Ce que ça fait

Version mobile des mondes (<picture> avec media), stories et cartes hautes. Le tiers haut reste calme pour le texte.

## Intégration

```html
<img src="ile-verticale.png" alt="" width="2048" height="2048" loading="lazy" decoding="async">
```

Convertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt mondes-verticaux`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `ile-verticale.png` | nano_banana_pro | A single floating mossy island with a waterfall high above a sea of clouds, vertical composition, calm upper third. |
| `cascade-nuages-v.png` | nano_banana_pro | A tall waterfall falling from a cliff edge into a sea of clouds, vertical composition. |
| `escalier-v.png` | nano_banana_pro | A narrow white staircase climbing up through clouds into light, vertical composition. |
| `tour-lune.png` | nano_banana_pro | A slender stone tower under a huge pale moon, blue night, vertical composition, calm sky at top. |
| `pente-fleurs-v.png` | nano_banana_pro | A steep slope of wildflowers leading up to a single tree at golden hour, vertical composition. |
| `phare-brume-v.png` | nano_banana_pro | A white lighthouse on a cliff in thick sea fog, vertical composition, soft light. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
