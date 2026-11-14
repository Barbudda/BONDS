# Boucles longues (30 s)

## Ce que ça fait

Fonds très calmes où une boucle de 8 s se verrait. 480p : à poser sous du grain (fonds/grain) ou flouté.

## Intégration

```html
<video autoplay muted loop playsinline preload="metadata" poster="poster.jpg">
  <source src="houle-horizon-30.mp4" type="video/mp4">
</video>
```

Recompresser avant production (HandBrake, H.264, CRF 26, sans piste audio) et extraire un poster.
En `prefers-reduced-motion: reduce`, ne pas lancer la lecture : afficher le poster.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt boucles-longues`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `houle-horizon-30.mp4` | seedance_2_5 | Wide shot of gentle ocean swell under an overcast sky, waves rolling slowly toward the camera, 30 seconds, static camera, muted blue grey. |
| `flamme-bougie-30.mp4` | seedance_2_5 | A single candle flame on a dark background, almost still, tiny flickers, 30 seconds, static macro shot. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
