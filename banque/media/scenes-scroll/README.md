# Scènes de caméra pour le scroll

## Ce que ça fait

Plans continus faits pour motion/video-scrub : la page fait avancer la caméra. Encoder avec une image clé par frame (ffmpeg -g 1) pour un scrub fluide, et poser un poster.

## Intégration

```html
<video autoplay muted loop playsinline preload="metadata" poster="poster.jpg">
  <source src="plongee-nuages.mp4" type="video/mp4">
</video>
```

Recompresser avant production (HandBrake, H.264, CRF 26, sans piste audio) et extraire un poster.
En `prefers-reduced-motion: reduce`, ne pas lancer la lecture : afficher le poster.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt scenes-scroll`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `plongee-nuages.mp4` | seedance_2_0 | The camera descends slowly through thick white clouds and emerges above a green valley with a winding river. |
| `approche-ile.mp4` | seedance_2_0 | Slow forward dolly toward a mossy floating island with a waterfall, floating above a sea of clouds, soft morning light. |
| `traversee-fleurs.mp4` | seedance_2_0 | Low camera gliding forward through a valley of glowing wildflowers at golden hour. |
| `montee-lac.mp4` | seedance_2_0 | The camera rises from just above a still misty lake to reveal mountains behind the fog. |
| `orbite-cristal.mp4` | seedance_2_0 | Slow orbit around a large glowing crystal floating in a dark cave, light refracting on the walls. |
| `passage-porte.mp4` | seedance_2_0 | The camera moves forward through an open door frame standing in a pale desert into a lush green meadow. |
| `survol-archipel.mp4` | seedance_2_0 | Forward flight over an archipelago of floating islands above a sea of clouds. |
| `foret-avance.mp4` | seedance_2_0 | Forward glide along a misty forest path with god rays through the trees. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
