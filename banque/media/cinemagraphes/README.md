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

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
