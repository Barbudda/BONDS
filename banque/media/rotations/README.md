# Rotations pour le scroll

## Ce que ça fait

Un spécimen qui fait un tour sur lui-même pendant que la page défile (motion/video-scrub). Fond uni : poser la vidéo en mix-blend-mode ou sur la même couleur que la section. Encoder avec une image clé par frame.

## Intégration

```html
<video autoplay muted loop playsinline preload="metadata" poster="poster.jpg">
  <source src="rotation-ile-mousse.mp4" type="video/mp4">
</video>
```

Recompresser avant production (HandBrake, H.264, CRF 26, sans piste audio) et extraire un poster.
En `prefers-reduced-motion: reduce`, ne pas lancer la lecture : afficher le poster.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt rotations`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `rotation-ile-mousse.mp4` | seedance_2_0 | A floating mossy rock island with ferns on a plain soft white background. |
| `rotation-cristaux-noir.mp4` | seedance_2_0 | A floating granite rock covered with cobalt blue crystals on a pure black background. |
| `rotation-fleurs-noir.mp4` | seedance_2_0 | A floating rock covered with tiny white wildflowers on a pure black background. |
| `rotation-glace.mp4` | seedance_2_0 | A floating block of clear ice on a pale blue-grey background, light passing through it. |
| `rotation-sphere-chrome.mp4` | seedance_2_0 | A polished chrome sphere floating on a soft grey studio background, reflections moving as it turns. |
| `rotation-ile-ciel.mp4` | seedance_2_0 | A floating mossy island with a small waterfall in a bright cloudy sky, clouds drifting behind it. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
