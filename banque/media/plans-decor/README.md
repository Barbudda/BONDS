# Plans de décor pour parallaxe

## Ce que ça fait

Couches transparentes à empiler pour fabriquer une scène en profondeur : fond (montagnes lointaines), milieu (crêtes, îles), avant (feuillage, nuages). Chaque couche reçoit une vitesse différente dans motion/parallaxe ou --bq-k dans motion/scene-epinglee.

## Intégration

```html
<img src="nuages-banc-avant.png" alt="" width="2048" height="2048" loading="lazy" decoding="async">
```

Convertir en AVIF ou WebP avant production (squoosh.app), et toujours réserver les dimensions.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt plans-decor`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `nuages-banc-avant.png` | gpt_image_2_6 | A wide bank of soft white cumulus clouds filling the lower third of the frame, for a foreground layer, upper part empty. |
| `nuages-epars.png` | gpt_image_2_6 | Scattered small wispy white clouds spread across the frame with lots of empty space between them. |
| `brume-bande.png` | gpt_image_2_6 | A long horizontal band of soft translucent white mist across the middle of the frame, feathered edges. |
| `feuillage-cadre-gauche.png` | gpt_image_2_6 | Lush dark green ferns and broad leaves entering from the left edge of the frame as a foreground framing element, rest of the frame empty. |
| `feuillage-cadre-bas.png` | gpt_image_2_6 | Wild flowers and tall grasses along the bottom edge of the frame, backlit, rest of the frame empty. |
| `montagnes-loin.png` | gpt_image_2_6 | A distant layered mountain range seen as flat pale blue-grey silhouettes along the lower half, top half empty. |
| `montagnes-proches.png` | gpt_image_2_6 | A closer mountain ridge as a darker blue silhouette along the bottom of the frame, top empty. |
| `pins-silhouette.png` | gpt_image_2_6 | A row of pine tree silhouettes of varied heights along the bottom of the frame, deep green almost black. |
| `oiseaux-vol.png` | gpt_image_2_6 | A loose flock of small birds in flight as dark silhouettes scattered across the frame. |
| `petales-vol.png` | gpt_image_2_6 | Drifting pale pink cherry blossom petals scattered across the frame at different sizes, some slightly blurred. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
