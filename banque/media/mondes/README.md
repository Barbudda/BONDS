# Mondes oniriques

## Ce que ça fait

Heros et sections plein cadre de sites créatifs, en object-fit: cover sous un voile (composants/photo). Laisser respirer : un monde par écran, texte posé dans la zone calme.

## Intégration

```html
<img src="lac-brume-barque.png" alt="" width="2048" height="2048" loading="lazy" decoding="async">
```

Convertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt mondes`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `lac-brume-barque.png` | nano_banana_pro | A perfectly still mountain lake in morning fog, a lone wooden rowing boat in the middle, mirror reflection, pine forest fading into the mist. |
| `montagnes-pastel-soleil.png` | nano_banana_pro | Minimal layered pastel mountain ridges receding into haze, teal to cream gradient, a small pale orange sun low in the sky, lots of empty sky. |
| `mer-de-nuages-nuit.png` | nano_banana_pro | A sea of clouds seen from above under a deep blue starry night sky, moonlight on the cloud tops. |
| `vallee-fleurs.png` | nano_banana_pro | A valley of wildflowers glowing softly at golden hour, tiny floating light particles, distant hills in haze, shallow depth of field. |
| `pavillon-mer.png` | nano_banana_pro | A minimal wooden shelter at the end of a stone pier facing a calm sea at dusk, pink and amber sky, long reflections. |
| `escalier-nuages.png` | nano_banana_pro | A white stone staircase rising through soft clouds toward a bright opening of light. |
| `lune-dunes.png` | nano_banana_pro | A giant pale moon rising over sculpted desert dunes at blue hour, sharp ridge lines, silent. |
| `serre-foret-neige.png` | nano_banana_pro | A glass greenhouse glowing warmly in a snowy pine forest at night, snow falling softly. |
| `archipel-flottant.png` | nano_banana_pro | An archipelago of floating mossy islands with thin waterfalls above a sea of clouds, distant islands faded in atmospheric haze, soft morning light. |
| `bibliotheque-ciel.png` | nano_banana_pro | Tall wooden bookshelves standing in an open sky above the clouds, warm light on the books, surreal and serene. |
| `foret-lumiere.png` | nano_banana_pro | An ancient forest with giant mossy trunks, god rays through morning mist, soft green and gold. |
| `porte-desert.png` | nano_banana_pro | A lone wooden door frame standing open in a pale desert, through it a lush green meadow under a different sky. |
| `jardin-brume.png` | nano_banana_pro | A zen garden with raked gravel, a single red maple and mossy stones, light mist, quiet morning. |
| `grotte-cristal.png` | nano_banana_pro | A vast cave with giant translucent crystals and a single beam of light falling from an opening above, dust in the light. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
