# Textures rétro et analogiques

## Ce que ça fait

Surimpressions en mix-blend-mode (screen, overlay, multiply) pour donner un grain analogique à une page : VHS, pellicule, risographie, holographique.

## Intégration

```html
<img src="vhs-bruit.png" alt="" width="2048" height="2048" loading="lazy" decoding="async">
```

Convertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt textures-retro`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `vhs-bruit.png` | nano_banana_pro | VHS tape static noise with faint horizontal tracking lines and chromatic fringing, dark grey. |
| `pellicule-poussiere.png` | nano_banana_pro | Scanned film with dust specks, fine scratches and grain on a neutral mid grey. |
| `papier-holographique.png` | nano_banana_pro | Holographic foil paper with soft rainbow sheen and fine creases. |
| `grain-riso.png` | nano_banana_pro | Risograph print grain, uneven ink coverage, fine dots, off-white paper. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
