# Îles flottantes détourées

## Ce que ça fait

Décors de récit au scroll : chaque île est un PNG transparent à poser en couche (motion/parallaxe, motion/flottants, motion/scene-epinglee). Mélanger deux ou trois tailles pour la profondeur, flouter les plus lointaines en CSS.

## Intégration

```html
<img src="ile-mousse-cascade.png" alt="" width="2048" height="2048" loading="lazy" decoding="async">
```

Convertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt iles-flottantes`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `ile-mousse-cascade.png` | gpt_image_2_6 | A floating island chunk of earth and rock seen from slightly below eye level, top covered in thick moss and ferns, a thin waterfall spilling off one edge and dissolving into mist, roots and stones hanging underneath. |
| `ile-pins-neige.png` | gpt_image_2_6 | A floating rock island with snowy pine trees and a tiny wooden cabin with a warm lit window, icicles and rocks hanging underneath. |
| `ile-desert-arche.png` | gpt_image_2_6 | A floating sandstone island with a natural rock arch and a few desert plants, warm ochre and rust tones, crumbling rock underneath. |
| `ile-cristaux.png` | gpt_image_2_6 | A floating dark basalt island with large glowing teal crystals growing from its top, faint light on the rock. |
| `ile-verger.png` | gpt_image_2_6 | A floating grassy island with a small orchard of blossoming trees, a few pink petals drifting off, earth and roots underneath. |
| `ile-phare.png` | gpt_image_2_6 | A floating cliff island with a small white lighthouse on a grassy top, rocky underside. |
| `ile-temple.png` | gpt_image_2_6 | A floating island with a tiny ancient stone temple ruin and two slender cypress trees, weathered rock underneath. |
| `ile-lac.png` | gpt_image_2_6 | A floating island holding a tiny turquoise lake that reflects the sky, reeds on the shore, rocks hanging below. |
| `rochers-flottants.png` | gpt_image_2_6 | A loose cluster of small floating rocks of different sizes with patches of moss, spread out with space between them. |
| `ile-serre.png` | gpt_image_2_6 | A floating island with a small glass greenhouse glowing warmly from inside at dusk, plants visible through the glass. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
