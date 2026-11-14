# Boucles abstraites et cosmiques

## Ce que ça fait

Fonds de hero animés pour sites créatifs, musique, tech : sous un voile, avec bouton pause.

## Intégration

```html
<video autoplay muted loop playsinline preload="metadata" poster="poster.jpg">
  <source src="fumee-couleur.mp4" type="video/mp4">
</video>
```

Recompresser avant production (HandBrake, H.264, CRF 26, sans piste audio) et extraire un poster.
En `prefers-reduced-motion: reduce`, ne pas lancer la lecture : afficher le poster.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt boucles-abstraites`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `fumee-couleur.mp4` | seedance_2_0 | Slow coloured smoke plumes in teal and coral swirling on a black background. |
| `meduses-lumineuses.mp4` | seedance_2_0 | Glowing translucent jellyfish drifting slowly in dark blue water. |
| `verre-irise-ondule.mp4` | seedance_2_0 | Iridescent glass surface slowly rippling, pearl white with rainbow edges. |
| `nebuleuse-derive.mp4` | seedance_2_0 | Slow drift through a pink and violet nebula with twinkling stars. |
| `particules-or.mp4` | seedance_2_0 | Fine golden particles floating and swirling slowly on a deep black background. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
