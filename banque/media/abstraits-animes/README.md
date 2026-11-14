# Abstraits animés

## Ce que ça fait

Les images du pack abstrait (et quelques objets) mises en mouvement à partir de l'image d'origine : même rendu, en boucle. Fond de hero vivant, sous un voile, avec bouton pause ; ou en video-scrub pour lier le mouvement au scroll.

## Intégration

```html
<video autoplay muted loop playsinline preload="metadata" poster="poster.jpg">
  <source src="chrome-plis-anime.mp4" type="video/mp4">
</video>
```

Recompresser avant production (HandBrake, H.264, CRF 26, sans piste audio) et extraire un poster.
En `prefers-reduced-motion: reduce`, ne pas lancer la lecture : afficher le poster.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt abstraits-animes`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `chrome-plis-anime.mp4` | seedance_2_0 | The chrome sheets slowly fold and unfold like heavy silk in a soft breeze, reflections sliding along the folds. |
| `verre-irise-anime.mp4` | seedance_2_0 | The iridescent glass sheets gently undulate and slide over each other, rainbow edges shimmering. |
| `fluide-holographique-anime.mp4` | seedance_2_0 | The holographic liquid ribbon keeps flowing and twisting slowly through space, reflections travelling along it. |
| `fleur-verre-anime.mp4` | seedance_2_0 | The glass flower slowly opens its petals on a deep black background, light refracting through the glass. |
| `meduse-verre-anime.mp4` | seedance_2_0 | The glass jellyfish pulses slowly and drifts upward on a deep black background, tentacles trailing, inner glow breathing. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
