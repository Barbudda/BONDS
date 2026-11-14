# Boucles vidéo d'ambiance

## Ce que ça fait

Fonds de hero en <video autoplay muted loop playsinline> avec poster, toujours sous un scrim et avec un bouton pause (composant hero-plein-cadre).

## Intégration

```html
<video autoplay muted loop playsinline preload="metadata" poster="poster.jpg">
  <source src="houle-vue-haut.mp4" type="video/mp4">
</video>
```

Recompresser avant production (HandBrake, H.264, CRF 26, sans piste audio) et extraire un poster.
En `prefers-reduced-motion: reduce`, ne pas lancer la lecture : afficher le poster.

## Réglages

Chaque média se régénère ou se décline depuis sa recette : `npm run banque-media -- --prompt boucles`.

| Fichier | Modèle | Prompt |
|---|---|---|
| `houle-vue-haut.mp4` | seedance_2_0 | Drone shot looking straight down at deep blue Atlantic swell rolling slowly over a sandbar, white foam lines forming and dissolving, very slow forward drift, calm morning light. |
| `ecume-sable.mp4` | seedance_2_0 | Low angle close shot of a thin sheet of sea foam sliding up wet sand and retreating, late afternoon golden light, shallow depth of field, static camera. |
| `mousse-lavage.mp4` | seedance_2_0 | Macro of thick white car wash foam slowly sliding down a dark glossy car door panel, soft studio light, static camera. |
| `vague-profil.mp4` | seedance_2_0 | Side view of a clean glassy wave peeling slowly along a reef, turquoise water, morning light, smooth slow motion, camera on a tripod on the shore. |

## Accessibilité et mouvement réduit

Décoratif par défaut (`alt=""`). Si l'image porte un sens, écrire un alt qui décrit ce qu'elle montre pour ce site-là.
