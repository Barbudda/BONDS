# Boucles oniriques et abstraites

## Ce que ça fait

Fonds de hero vivants pour sites créatifs, en <video autoplay muted loop playsinline> sous un voile, avec bouton pause (composants/hero-plein-cadre).

## Intégration

```html
<video autoplay muted loop playsinline preload="metadata" poster="poster.jpg">
  <source src="nuages-derive.mp4" type="video/mp4">
</video>
```

Recompresser avant production (HandBrake, H.264, CRF 26, sans piste audio) et extraire un poster.
En `prefers-reduced-motion: reduce`, ne pas lancer la lecture : afficher le poster.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt boucles-reves`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `nuages-derive.mp4` | seedance_2_0 | Soft clouds drifting slowly across a pastel sky, static camera. |
| `rubans-soie.mp4` | seedance_2_0 | Abstract flowing silk ribbons slowly folding in space, iridescent pale tones on a light background. |
| `metal-liquide.mp4` | seedance_2_0 | A chrome liquid blob slowly morphing in a soft grey studio, gentle reflections. |
| `aurore.mp4` | seedance_2_0 | Aurora borealis rippling slowly over a dark mountain ridge, static camera, stars. |
| `encre-eau.mp4` | seedance_2_0 | Clouds of dark ink slowly blooming in clear water against a white background. |
| `cristal-tournant.mp4` | seedance_2_0 | A faceted clear crystal slowly rotating on a dark background, rainbow light refractions. |
| `poussiere-lumiere.mp4` | seedance_2_0 | Dust particles floating slowly in a single beam of warm light in a dark room. |
| `cascade-nuages.mp4` | seedance_2_0 | A waterfall pouring off a cliff edge into a sea of clouds, slow motion, static camera. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
