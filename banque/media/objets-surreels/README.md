# Objets surréels détourés

## Ce que ça fait

Pièces centrales de hero créatif, à faire flotter (motion/flottants) ou tourner légèrement au scroll. PNG transparent sur une couleur du thème.

## Intégration

```html
<img src="sphere-chrome.png" alt="" width="2048" height="2048" loading="lazy" decoding="async">
```

Convertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt objets-surreels`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `sphere-chrome.png` | gpt_image_2_6 | A perfect polished chrome sphere reflecting a soft studio environment. |
| `fleur-verre.png` | gpt_image_2_6 | A delicate flower made of clear blown glass with subtle colour tints. |
| `bonsai-rocher.png` | gpt_image_2_6 | A small bonsai tree growing on a floating mossy rock. |
| `sablier-dunes.png` | gpt_image_2_6 | An hourglass containing tiny sand dunes and a miniature moon instead of plain sand. |
| `planete-anneaux.png` | gpt_image_2_6 | A small stylised planet with soft pastel rings, matte surface. |
| `eclat-cristal.png` | gpt_image_2_6 | A glowing teal crystal shard, faceted, emitting soft light. |
| `lune-papier.png` | gpt_image_2_6 | A crescent moon made of folded cream paper, handcrafted. |
| `meduse-verre.png` | gpt_image_2_6 | A translucent glass jellyfish with soft internal glow and trailing tentacles. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
