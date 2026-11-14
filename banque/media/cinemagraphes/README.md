# Cinémagraphes

## Ce que ça fait

Les mondes rangés, animés à partir de l'image d'origine : le cadre ne bouge pas, seuls l'eau, la brume, la lumière ou les étoiles vivent. Le poster de la vidéo est l'image source : aucun saut au chargement.

## Intégration

```html
<video autoplay muted loop playsinline preload="metadata" poster="poster.jpg">
  <source src="archipel-anime.mp4" type="video/mp4">
</video>
```

Recompresser avant production (HandBrake, H.264, CRF 26, sans piste audio) et extraire un poster.
En `prefers-reduced-motion: reduce`, ne pas lancer la lecture : afficher le poster.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt cinemagraphes`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `archipel-anime.mp4` | seedance_2_0 | The waterfalls pour continuously from the floating islands, the sea of clouds drifts slowly below. |
| `lac-brume-anime.mp4` | seedance_2_0 | Morning mist drifts slowly across the still lake, faint ripples around the boat. |
| `vallee-fleurs-anime.mp4` | seedance_2_0 | The wildflowers sway gently in a light breeze, tiny light particles float upward. |
| `foret-lumiere-anime.mp4` | seedance_2_0 | The god rays shift softly as mist drifts between the trunks, dust glittering in the light. |
| `piscine-nuages-anime.mp4` | seedance_2_0 | The pool surface ripples gently and the sea of clouds below drifts slowly. |
| `salle-eau-anime.mp4` | seedance_2_0 | Slow ripples cross the water floor, the reflections of the columns waver, light from the skylight shifts. |
| `galaxie-anime.mp4` | seedance_2_0 | The spiral galaxy rotates very slowly, stars twinkling faintly. |
| `planete-jardin-anime.mp4` | seedance_2_0 | The tiny planet turns slowly, its trees swaying slightly, sunlight sliding across it. |
| `grotte-cristal-anime.mp4` | seedance_2_0 | Dust drifts through the beam of light, the crystals shimmer softly. |
| `mer-nuages-nuit-anime.mp4` | seedance_2_0 | The sea of clouds flows slowly under the still starry sky, moonlight moving on the cloud tops. |
| `lune-dunes-anime.mp4` | seedance_2_0 | Sand blows gently off the dune ridges, the moon stays still. |
| `pavillon-mer-anime.mp4` | seedance_2_0 | The calm sea moves gently, reflections of the sky shimmer, clouds drift slowly. |
| `serre-neige-anime.mp4` | seedance_2_0 | Snow falls softly in front of the glowing greenhouse, the warm light flickers faintly. |
| `maison-falaise-anime.mp4` | seedance_2_0 | Fog rolls slowly past the cliff and the glass house, the sea moves far below. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
