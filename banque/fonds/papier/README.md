# Papier et toile

## Ce que ça fait

Donne à une surface le relief d'un papier à grain, d'une toile de lin ou d'un papier vergé. La
texture est un filtre SVG (`feTurbulence` éclairé par `feDiffuseLighting`) en data-URI, multiplié
sur une couleur que l'on règle par variable. Une vraie photo posée dessus s'imprime dans le
papier : ses blancs prennent sa couleur et le relief passe au travers.

## Quand s'en servir / quand l'éviter

- Oui : carte de restaurant ou de maison de thé, page « à propos » d'un artisan, encart de
  citation, fond d'un portfolio d'illustration ; photos de client à présenter comme des tirages.
- Non : interface dense (tableau, formulaire long), fond sombre (le relief et la photo se
  multiplient : sur du noir ils disparaissent), photo de produit dont la couleur exacte compte.

## Intégration

```html
<link rel="stylesheet" href="papier.css">

<section class="bq-papier">…</section>
<article class="bq-papier bq-papier--toile">…</article>

<!-- Photo imprimée sur le papier -->
<section class="bq-papier">
  <figure>
    <img class="bq-papier__photo" src="theiere-960.jpg"
         srcset="theiere-640.jpg 640w, theiere-960.jpg 960w, theiere-1440.jpg 1440w"
         sizes="(min-width: 900px) 40vw, 100vw"
         width="1440" height="1800" alt="Théière en fonte et bols sur le comptoir"
         style="--bq-papier-ratio: 4 / 5; --bq-papier-point: 50% 40%"
         loading="lazy" decoding="async">
    <figcaption>Photo : Prénom Nom</figcaption>
  </figure>
</section>
```

`bq-papier__photo` se pose sur une vraie `<img>` placée n'importe où dans un élément
`.bq-papier` : elle passe en `mix-blend-mode: multiply` et se recadre seule en `object-fit:
cover` au ratio de `--bq-papier-ratio`. Aucun élément entre l'image et le papier ne doit créer de
contexte d'empilement (`isolation`, `transform`, `opacity`, `filter`), sinon la fusion s'arrête à
lui. La pièce est en CSS pur : elle ne lit pas `data-bq-point`, le point d'intérêt se donne en
variable. Aucun pixel n'est lu : pas de contrainte CORS, et tout marche en `file://`. Ne pas
envelopper la photo dans un cadre `.bq-photo` (`composants/photo`) : il isole son contenu et
coupe la fusion. Sans script, la pièce ne sait pas masquer une image introuvable : toujours
donner `width` et `height`, et un `alt` court.

La classe pose `background-color`, `background-image` et `background-blend-mode` sur l'élément :
ne pas lui donner un autre `background` par ailleurs.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-papier-couleur` | `var(--c-fond)` | teinte du papier |
| `--bq-papier-relief` | `70%` | force du relief, de `0%` (aplat) à `100%` (brut) |
| `--bq-papier-taille` | `400px` | côté de la tuile : plus grand, fibres plus grosses |
| `--bq-papier-texture` | papier à grain | `url(...)` d'une autre texture en niveaux de gris |
| `--bq-papier-ratio` | `auto` | ratio de la photo imprimée (`4 / 5`, `1`, `3 / 2`) |
| `--bq-papier-point` | `50% 50%` | point d'intérêt de la photo au recadrage |
| `--bq-papier-encrage` | `1` | densité du tirage : `0.85` pour une photo qui s'efface un peu dans le papier |
| `--bq-papier-filtre` | `contrast(1.04)` | filtre CSS appliqué à la photo avant impression |

### Réglages conseillés selon la photo

| Photo | Classes et réglages |
|---|---|
| Claire, fond blanc ou ciel | `bq-papier__photo` seul : les blancs fondent dans le papier, le sujet se détache sans cadre |
| Moyenne | `bq-papier__photo`, ou `bq-papier__photo--encre` pour un tirage à une encre |
| Sombre | ajouter `bq-papier__photo--sombre` (ombres rouvertes), sinon le tirage se bouche |
| Presque noire (scène de nuit) | à éviter sur papier : la multiplication ne garde qu'un rectangle noir |
| Papier teinté ou kraft | `bq-papier__photo--encre` : une photo couleur multipliée sur du kraft vire au brun sale |

## Variantes

- `bq-papier` seul : papier à grain, type aquarelle.
- `bq-papier--toile` : trame de lin, deux sens de fil.
- `bq-papier--verge` : fibres longues horizontales.
- Carton kraft : `--bq-papier-couleur: #c9a878; --bq-papier-relief: 100%` sur la variante vergée.
- `bq-papier__photo` : photo couleur imprimée sur le papier.
- `bq-papier__photo--encre` : tirage à une encre (niveaux de gris multipliés).
- `bq-papier__photo--sombre` : rouvre les ombres d'une photo sombre, cumulable avec `--encre`.

## Accessibilité et mouvement réduit

Aucun mouvement, rien à réduire. La photo imprimée reste une `<img>` avec son `alt`. Le relief assombrit la couleur de quelques points par endroits :
garder un texte AA sur la teinte choisie, avec un relief inférieur à 85 % sous du petit corps.

## Performance

Une tuile de 400 px rastérisée une fois par le navigateur puis répétée. `background-blend-mode`
est calculé au moment de la peinture, sans calque supplémentaire. Chaque photo imprimée
(`mix-blend-mode`) demande un calque de mélange : sans gêne pour quelques tirages par page. Éviter d'animer la taille ou
la couleur en continu (repeinture de toute la surface).

## Avec React / Next.js

Aucun JS : importer `papier.css` et poser la classe.

```jsx
export function Carte({ children }) {
  return <article className="bq-papier bq-papier--verge">{children}</article>;
}
```
