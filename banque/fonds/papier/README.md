# Papier et toile

## Ce que ça fait

Donne à une surface le relief d'un papier à grain, d'une toile de lin ou d'un papier vergé. La
texture est un filtre SVG (`feTurbulence` éclairé par `feDiffuseLighting`) en data-URI, multiplié
sur une couleur que l'on règle par variable.

## Quand s'en servir / quand l'éviter

- Oui : carte de restaurant ou de maison de thé, page « à propos » d'un artisan, encart de
  citation, fond d'un portfolio d'illustration.
- Non : interface dense (tableau, formulaire long), fond sombre (le relief se multiplie : sur du
  noir il disparaît), ou empilé sur une photo.

## Intégration

```html
<link rel="stylesheet" href="papier.css">

<section class="bq-papier">…</section>
<article class="bq-papier bq-papier--toile">…</article>
```

La classe pose `background-color`, `background-image` et `background-blend-mode` sur l'élément :
ne pas lui donner un autre `background` par ailleurs.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-papier-couleur` | `var(--c-fond)` | teinte du papier |
| `--bq-papier-relief` | `70%` | force du relief, de `0%` (aplat) à `100%` (brut) |
| `--bq-papier-taille` | `400px` | côté de la tuile : plus grand, fibres plus grosses |
| `--bq-papier-texture` | papier à grain | `url(...)` d'une autre texture en niveaux de gris |

## Variantes

- `bq-papier` seul : papier à grain, type aquarelle.
- `bq-papier--toile` : trame de lin, deux sens de fil.
- `bq-papier--verge` : fibres longues horizontales.
- Carton kraft : `--bq-papier-couleur: #c9a878; --bq-papier-relief: 100%` sur la variante vergée.

## Accessibilité et mouvement réduit

Aucun mouvement, rien à réduire. Le relief assombrit la couleur de quelques points par endroits :
garder un texte AA sur la teinte choisie, avec un relief inférieur à 85 % sous du petit corps.

## Performance

Une tuile de 400 px rastérisée une fois par le navigateur puis répétée. `background-blend-mode`
est calculé au moment de la peinture, sans calque supplémentaire. Éviter d'animer la taille ou
la couleur en continu (repeinture de toute la surface).

## Avec React / Next.js

Aucun JS : importer `papier.css` et poser la classe.

```jsx
export function Carte({ children }) {
  return <article className="bq-papier bq-papier--verge">{children}</article>;
}
```
