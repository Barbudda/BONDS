# Soie

## Ce que ça fait

Des rubans de soie irisés traversent le fond en ondulant lentement : ils se tordent, se pincent,
montrent leur envers, et un reflet glisse en travers. Shader WebGL aux couleurs du thème, avec un
repli canvas 2D puis un repli en dégradé CSS.

## Quand s'en servir / quand l'éviter

- Oui : un hero ou une section d'ouverture sans photo (mode, soin, parfum, bijou, studio), une
  page abstraite et calme, derrière un titre court posé sur une plaque ou un voile.
- Non : derrière un long texte sans voile ; à plusieurs endroits de la même page (un seul fond
  animé à la fois à l'écran) ; à la place d'une photo quand le client en a de bonnes.

## Intégration

```html
<link rel="stylesheet" href="soie.css">
<script src="soie.js" defer></script>

<section style="position: relative; isolation: isolate; overflow: hidden">
  <div data-bq-soie></div>
  <h1>…</h1>
</section>
```

Le conteneur couvre son parent et passe dessous (`z-index: -1`) : le parent doit porter
`position: relative` et `isolation: isolate`. Le script y ajoute un canvas. Les couleurs viennent
du contrat : `--c-fond` pour le fond, `--c-accent-doux` et `--c-accent` pour les rubans, et un
reflet irisé tiré de `--c-focus`. Si le thème arrive après le script, les couleurs sont relues au
chargement complet de la page ; pour un changement de thème à chaud, toucher n'importe quel
attribut du conteneur (`el.setAttribute("data-theme", "x")`) les fait relire.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-soie-densite` | `5` | nombre de rubans, de 1 à 8 |
| `data-bq-soie-vitesse` | `1` | vitesse de l'ondulation ; `0` fige |
| `data-bq-soie-largeur` | `1` | largeur des rubans |
| `data-bq-soie-amplitude` | `1` | hauteur des ondes |
| `data-bq-soie-torsion` | `1` | fréquence des vrilles ; `0` : rubans à plat |
| `data-bq-soie-angle` | `-12` | inclinaison des rubans, en degrés |
| `data-bq-soie-echelle` | `1` | échelle de rendu (0,5 : deux fois moins de pixels par côté) |
| `data-bq-soie-dpr` | `1.5` | densité d'écran maximale |
| `data-bq-soie-instant` | `14` | instant affiché au départ et en mouvement réduit |
| `data-bq-soie-rendu` | `auto` | `2d` force le canvas 2D, `css` le dégradé seul |
| `--bq-soie-fond` ou `data-bq-soie-fond` | `--c-fond` | couleur de fond |
| `--bq-soie-couleur-1` ou `data-bq-soie-couleur-1` | `--c-accent-doux` | teinte claire des rubans |
| `--bq-soie-couleur-2` ou `data-bq-soie-couleur-2` | `--c-accent` | teinte dense des rubans |
| `--bq-soie-irise` ou `data-bq-soie-irise` | `--c-focus` mêlé au fond | reflet irisé |
| `--bq-soie-voile` | `0` | voile dans la couleur du fond, par-dessus les rubans |
| `--bq-soie-z` | `-1` | empilement |

Les attributs sont relus à chaud (MutationObserver). `BQ.soie.init(racine, options)` accepte les
mêmes réglages (`densite`, `vitesse`, `largeur`, `amplitude`, `torsion`, `angle`, `echelle`, `dpr`,
`instant`, `rendu`, `fond`, `couleur1`, `couleur2`, `irise`) et renvoie `{ destroy }`.

## Variantes

- Nuit : quatre couleurs en attributs sur un fond sombre, `data-bq-soie-densite="3"` et
  `data-bq-soie-largeur="1.8"` pour trois grands rubans lents.
- Rideau : `data-bq-soie-angle="90"` et `data-bq-soie-torsion="0.4"`, des pans presque verticaux.
- Discret : `--bq-soie-voile: 0.5`, les rubans deviennent une texture sous le texte.

## Accessibilité et mouvement réduit

Fond décoratif : le canvas est `aria-hidden` et ne capte aucun clic. Avec
`prefers-reduced-motion: reduce`, une seule image fixe est dessinée (l'instant
`data-bq-soie-instant`), sans boucle. Les rubans mêlent teintes claires et denses : un texte posé
directement dessus ne tient pas 4,5:1 partout. Le poser sur une plaque opaque, ou monter
`--bq-soie-voile` jusqu'à ce que le contraste soit tenu sur la teinte la plus dense.

## Performance

Un triangle plein cadre, une boucle de huit rubans au plus par pixel, sans texture. La boucle rAF
s'arrête hors écran (IntersectionObserver), onglet caché, et en mouvement réduit. Rendu limité à
1,5 fois la densité de l'écran ; sur mobile, `data-bq-soie-echelle="0.6"` et une densité de 3 ou 4
suffisent. Sans WebGL, le canvas 2D dessine les mêmes rubans en bandes pleines (moins fin, même
mouvement) ; si aucun canvas ne répond, ou sans JS, le dégradé CSS du conteneur reste.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Soie(props) {
  const ref = useRef(null);
  useEffect(() => {
    const s = window.BQ.soie.init(ref.current);
    return () => s.destroy();
  }, []);
  return <div ref={ref} data-bq-soie {...props} />;
}
```

Charger `soie.js` avec `next/script` (`strategy="afterInteractive"`) ou l'importer dans le
composant client.
