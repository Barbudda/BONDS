# Spécimens flottants détourés

## Ce que ça fait

La pièce maîtresse d'un hero : un fragment de nature photoréaliste, comme un objet de musée, au centre de l'écran, avec des cartes de données ou des repères autour (composants/points-chauds, composants/cadre-reperes). Sur ciel clair ou fond noir.

## Intégration

```html
<img src="rocher-cristaux-bleus.png" alt="" width="2048" height="2048" loading="lazy" decoding="async">
```

Convertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt specimens`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `rocher-cristaux-bleus.png` | gpt_image_2_6 | A floating chunk of grey granite with dense clusters of vivid cobalt blue crystals and coral-like growth on top. |
| `rocher-fleurs-blanches.png` | gpt_image_2_6 | A floating rock entirely covered with tiny white wildflowers and fine grass. |
| `rocher-glace.png` | gpt_image_2_6 | A floating block of clear ice with trapped bubbles and a thin layer of snow on top. |
| `rocher-lave.png` | gpt_image_2_6 | A floating piece of black volcanic rock with glowing orange cracks and faint smoke. |
| `rocher-foret.png` | gpt_image_2_6 | A floating rock carrying a miniature dense pine forest with low mist between the trees. |
| `rocher-veines-or.png` | gpt_image_2_6 | A floating dark slate rock with thin veins of polished gold running through it. |
| `rocher-lichen-champignons.png` | gpt_image_2_6 | A floating mossy log fragment with orange lichen and small pale mushrooms. |
| `rocher-cascade.png` | gpt_image_2_6 | A floating rock with a tiny waterfall pouring from its top edge into mist below. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
