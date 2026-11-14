# Objets détourés

## Ce que ça fait

Compositions de hero et cartes produit : PNG à fond transparent, à poser sur une couleur du thème avec une ombre de contact CSS.

## Intégration

```html
<img src="coing.png" alt="" width="2048" height="2048" loading="lazy" decoding="async">
```

Convertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt objets`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `coing.png` | gpt_image_2_6 | A single ripe quince with one leaf, natural yellow with soft fuzz, studio product photo, isolated on a transparent background, no shadow. |
| `barre-laiton.png` | gpt_image_2_6 | Small brass ship wheel, aged patina, front view, studio product photo, isolated on a transparent background, no shadow. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
