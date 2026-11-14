# Métal liquide

## Ce que ça fait

Une goutte de métal poli flotte au-dessus de son ombre : un noyau et quelques lobes en orbite
fondent les uns dans les autres, et un studio (boîte à lumière, bande latérale, sol sombre) se
reflète sur la surface. Tout est calculé dans un shader WebGL par raymarching : aucune vidéo,
aucune image, et chaque aspect se règle par attribut.

Média proche : media/boucles-reves/metal-liquide.mp4. La vidéo donne un rendu plus riche mais figé ; cette pièce donne le même esprit, réglable et sans fichier.

## Quand s'en servir / quand l'éviter

- Oui : un hero sans photo autour d'un objet unique (bijou, horlogerie, technologie, fonderie,
  studio), une page d'attente ou de lancement, à côté d'un titre court.
- Non : derrière un long texte sans plaque ; à plusieurs endroits de la même page (un seul fond
  animé à la fois à l'écran) ; en plein cadre sur un mobile d'entrée de gamme sans baisser
  `data-bq-metal-qualite`.

## Intégration

```html
<link rel="stylesheet" href="metal-liquide.css">
<script src="metal-liquide.js" defer></script>

<section style="position: relative; isolation: isolate; overflow: hidden">
  <div data-bq-metal-liquide></div>
  <h1>…</h1>
</section>
```

Le conteneur couvre son parent et passe dessous (`z-index: -1`) : le parent doit porter
`position: relative` et `isolation: isolate`. Le script y ajoute un canvas à fond transparent.
Le plus simple pour trouver ses valeurs : ouvrir `demo.html`, bouger les curseurs du panneau,
puis copier le balisage affiché (seuls les réglages qui s'écartent du défaut y figurent).

Le fond vient du contrat (`--c-fond`). Si le thème arrive après le script, les couleurs sont
relues au chargement complet de la page ; pour un changement de thème à chaud, toucher n'importe
quel attribut du conteneur (`el.setAttribute("data-theme", "x")`) les fait relire.

### Lier le mouvement au scroll

L'instance renvoie `progres(p)`, avec `p` entre 0 et 1 : l'instant affiché avance de
`data-bq-metal-course` secondes sur la course. Sans pilote, `progres` décale la boucle qui continue
de tourner. Avec `data-bq-pilote="externe"` (ou dans une scène épinglée, `data-bq-scene-piece`),
la boucle est coupée et seul `progres` fait bouger la pièce : remonter la page rembobine.

```html
<section class="bq-scene" data-bq-scene data-bq-scene-hauteur="320">
  <div class="bq-scene__cadre">
    <div data-bq-metal-liquide data-bq-scene="0 1" data-bq-scene-piece data-bq-scene-garde data-bq-metal-course="12"></div>
    …
  </div>
</section>
```

Hors scène : `el.bqPilote.progres(p)` depuis le code du site, avec `data-bq-pilote="externe"`.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-metal-couleur` ou `--bq-metal-couleur` | `#e6e8ec` (argent) | couleur du métal : n'importe quelle couleur CSS |
| `data-bq-metal-fond` ou `--bq-metal-fond` | `--c-fond` | couleur de fond ; `transparent` pose la goutte sur la page |
| `data-bq-metal-ambiance` ou `--bq-metal-ambiance` | le fond | couleur que le métal reflète autour des lumières (utile sur fond transparent) |
| `data-bq-metal-x` / `-y` | `0` / `-0.04` | position de la goutte, en fraction du cadre (0,5 : bord droit ou bas) |
| `data-bq-metal-taille` | `1` | taille de la goutte |
| `data-bq-metal-lobes` | `4` | nombre de lobes en orbite, de 0 (sphère) à 6 |
| `data-bq-metal-viscosite` | `0.55` | fusion entre les lobes : bas, des billes qui se touchent ; haut, une seule masse molle |
| `data-bq-metal-ondes` | `1` | houle fine à la surface ; `0` : surface lisse |
| `data-bq-metal-contraste` | `1` | contraste des reflets |
| `data-bq-metal-irisation` | `0` | voile holographique sur les reflets, de 0 à 1 |
| `data-bq-metal-ombre` | `0.3` | ombre au sol |
| `data-bq-metal-vitesse` | `1` | vitesse de la déformation ; `0` fige |
| `data-bq-metal-suivi` | `0` | de 0 à 1 : un lobe s'étire doucement vers le pointeur |
| `data-bq-metal-instant` | `5` | instant affiché au départ et en mouvement réduit |
| `data-bq-metal-course` | `6` | secondes de mouvement parcourues quand `progres` va de 0 à 1 |
| `data-bq-metal-qualite` / `-dpr` | `1` / `1.5` | échelle de rendu et densité d'écran maximale |
| `data-bq-metal-rendu` | `auto` | `2d` force le canvas 2D, `css` le dégradé seul |
| `data-bq-pilote="externe"` | absent | coupe la boucle : seul `progres(p)` fait avancer la goutte |
| `--bq-metal-z` | `-1` | empilement |

Les attributs sont relus à chaud (MutationObserver). `BQ.metalLiquide.init(racine, options)` accepte
les mêmes réglages en options (`x`, `y`, `taille`, `lobes`, `viscosite`, `ondes`, `contraste`, `irisation`, `ombre`, `vitesse`, `instant`, `course`, `suivi`, `qualite`, `dpr`, `couleur`, `fond`, `ambiance`, `rendu`, `pilote`) et renvoie `{ destroy, progres(p), instances }`.

## Variantes

Recettes de couleurs prêtes (les boutons du panneau de la démo) :

| Recette | Attributs |
|---|---|
| Argent | `data-bq-metal-couleur="#e6e8ec" data-bq-metal-fond="#c9cdd2"` |
| Or | `data-bq-metal-couleur="#f3c56e" data-bq-metal-fond="#e9dfcc"` |
| Cuivre | `data-bq-metal-couleur="#e89c7d" data-bq-metal-fond="#e6d8cf"` |
| Nuit | `data-bq-metal-couleur="#a9b7dc" data-bq-metal-fond="#0b0d12"` |
| Nacre | `data-bq-metal-couleur="#f4ebe6" data-bq-metal-fond="#efe9e2" data-bq-metal-irisation="0.7"` |

- Bille : `data-bq-metal-lobes="0" data-bq-metal-ondes="0"`, une sphère de chrome parfaite.
- Mercure : `data-bq-metal-viscosite="0.2" data-bq-metal-lobes="6"`, des billes qui se touchent à peine.
- À côté du titre : `data-bq-metal-x="0.24" data-bq-metal-taille="1.2"`.
- Vivante : `data-bq-metal-suivi="0.8"`, la goutte s'étire vers la souris.
- Sur la page : `data-bq-metal-fond="transparent"`, le canvas ne peint que la goutte et son ombre.

## Accessibilité et mouvement réduit

Fond décoratif : le canvas est `aria-hidden` et ne capte aucun clic. Avec
`prefers-reduced-motion: reduce`, une seule image fixe est dessinée (l'instant
`data-bq-metal-instant`), sans boucle, sans suivi du pointeur, et `progres` ne la fait pas bouger.
Le métal et le verre mêlent zones claires et sombres : un texte posé directement dessus ne tient
pas 4,5:1 partout. Le poser sur une plaque opaque, ou placer la pièce à côté du texte avec
`data-bq-metal-x`.

## Performance

Un triangle plein cadre ; le raymarching (56 pas au plus) ne tourne que dans le disque qui contient la goutte, le reste du cadre coûte une ligne. La boucle rAF s'arrête hors écran (IntersectionObserver), onglet caché, sous pilote
externe et en mouvement réduit. Rendu limité à 1,5 fois la densité de l'écran ; sur mobile,
`data-bq-metal-qualite="0.6"` allège nettement sans que l'œil le voie sur des formes aussi douces.
Sans WebGL, un canvas 2D dessine une version simplifiée (mêmes formes, reflets en dégradés) ; si
aucun canvas ne répond, ou sans JS, le dégradé CSS du conteneur reste. `destroy()` retire
observers, écouteurs, boucle et canvas, et libère le contexte WebGL.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function MetalLiquide(props) {
  const ref = useRef(null);
  useEffect(() => {
    const piece = window.BQ.metalLiquide.init(ref.current);
    return () => piece.destroy();
  }, []);
  return <div ref={ref} data-bq-metal-liquide="" {...props} />;
}

// <MetalLiquide data-bq-metal-couleur="#f3c56e" />
```

Charger `metal-liquide.js` avec `next/script` (`strategy="afterInteractive"`) ou l'importer dans le
composant client. Les props `data-bq-metal-*` passent telles quelles et sont relues à chaud : un
état React qui change un attribut suffit à régler la pièce.
