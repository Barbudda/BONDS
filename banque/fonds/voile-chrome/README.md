# Voile chrome

## Ce que ça fait

Un voile de métal poli traverse le fond : ses plis se creusent, dérivent et se défont comme une
soie lourde, et les reflets d'un studio (boîte à lumière, bande latérale, sol sombre) glissent le
long des plis. Tout est calculé dans un shader WebGL : aucune vidéo, aucune image, et chaque
aspect se règle par attribut.

Média proche : media/abstraits-animes/chrome-plis-anime.mp4 (image source `media/abstrait/chrome-plis.png` ; pour un ruban holographique, `media/abstraits-animes/fluide-holographique-anime.mp4`). La vidéo donne un rendu plus riche mais figé ; cette pièce donne le même esprit, réglable et sans fichier.

## Quand s'en servir / quand l'éviter

- Oui : un hero ou une ouverture de section sans photo (horlogerie, automobile, bijou, parfum,
  studio), une page produit sobre, derrière un titre court posé sur une plaque.
- Non : derrière un long texte sans plaque ; à plusieurs endroits de la même page (un seul fond
  animé à la fois à l'écran) ; à la place d'une photo quand le client en a de bonnes.

## Intégration

```html
<link rel="stylesheet" href="voile-chrome.css">
<script src="voile-chrome.js" defer></script>

<section style="position: relative; isolation: isolate; overflow: hidden">
  <div data-bq-voile-chrome></div>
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
`data-bq-voile-course` secondes sur la course. Sans pilote, `progres` décale la boucle qui continue
de tourner. Avec `data-bq-pilote="externe"` (ou dans une scène épinglée, `data-bq-scene-piece`),
la boucle est coupée et seul `progres` fait bouger la pièce : remonter la page rembobine.

```html
<section class="bq-scene" data-bq-scene data-bq-scene-hauteur="320">
  <div class="bq-scene__cadre">
    <div data-bq-voile-chrome data-bq-scene="0 1" data-bq-scene-piece data-bq-scene-garde data-bq-voile-course="12"></div>
    …
  </div>
</section>
```

Hors scène : `el.bqPilote.progres(p)` depuis le code du site, avec `data-bq-pilote="externe"`.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-voile-teinte` ou `--bq-voile-teinte` | `#e6e8ec` (argent) | teinte du métal : n'importe quelle couleur CSS |
| `data-bq-voile-fond` ou `--bq-voile-fond` | `--c-fond` | couleur de fond ; `transparent` pose le voile sur la page |
| `data-bq-voile-ambiance` ou `--bq-voile-ambiance` | le fond | couleur que le métal reflète autour des lumières (utile sur fond transparent) |
| `data-bq-voile-x` / `-y` | `0` / `0` | position du voile, en fraction du cadre (0,5 : bord droit ou bas) |
| `data-bq-voile-echelle` | `1` | taille du voile ; au-delà de 3 il couvre tout le cadre |
| `data-bq-voile-rotation` | `-24` | inclinaison du voile, en degrés |
| `data-bq-voile-largeur` | `1` | largeur de la bande, sans changer la taille des plis en long |
| `data-bq-voile-plis` | `4` | nombre de plis en travers, de 1 à 16 |
| `data-bq-voile-amplitude` | `1` | profondeur des plis ; `0` : tôle plane |
| `data-bq-voile-contraste` | `1` | contraste des reflets (0,5 satiné, 1,6 chrome dur) |
| `data-bq-voile-irisation` | `0` | voile holographique sur les reflets, de 0 à 1 |
| `data-bq-voile-ombre` | `0.22` | ombre portée sous le voile |
| `data-bq-voile-vitesse` | `1` | vitesse du mouvement ; `0` fige |
| `data-bq-voile-suivi` | `0` | de 0 à 1 : les reflets glissent avec le pointeur |
| `data-bq-voile-instant` | `14` | instant affiché au départ et en mouvement réduit |
| `data-bq-voile-course` | `6` | secondes de mouvement parcourues quand `progres` va de 0 à 1 |
| `data-bq-voile-qualite` / `-dpr` | `1` / `1.5` | échelle de rendu (0,5 : deux fois moins de pixels par côté) et densité d'écran maximale |
| `data-bq-voile-rendu` | `auto` | `2d` force le canvas 2D, `css` le dégradé seul |
| `data-bq-pilote="externe"` | absent | coupe la boucle : seul `progres(p)` fait avancer le voile |
| `--bq-voile-z` | `-1` | empilement |

Les attributs sont relus à chaud (MutationObserver). `BQ.voileChrome.init(racine, options)` accepte
les mêmes réglages en options (`x`, `y`, `echelle`, `rotation`, `largeur`, `plis`, `amplitude`, `contraste`, `irisation`, `ombre`, `vitesse`, `instant`, `course`, `suivi`, `qualite`, `dpr`, `teinte`, `fond`, `ambiance`, `rendu`, `pilote`) et renvoie `{ destroy, progres(p), instances }`.

## Variantes

Recettes de couleurs prêtes (les boutons du panneau de la démo) :

| Recette | Attributs |
|---|---|
| Argent | `data-bq-voile-teinte="#e6e8ec" data-bq-voile-fond="#dfe1e6"` |
| Or | `data-bq-voile-teinte="#f3c56e" data-bq-voile-fond="#efe7d8"` |
| Cuivre | `data-bq-voile-teinte="#e89c7d" data-bq-voile-fond="#ece1da"` |
| Nuit | `data-bq-voile-teinte="#a9b7dc" data-bq-voile-fond="#0b0d12"` |
| Nacre | `data-bq-voile-teinte="#f4ebe6" data-bq-voile-fond="#f3eee8" data-bq-voile-irisation="0.6"` |

- Plein cadre : `data-bq-voile-echelle="3.5"`, le métal couvre toute la section.
- Ruban : `data-bq-voile-largeur="0.45" data-bq-voile-plis="3"`, une bande étroite qui traverse.
- Rideau : `data-bq-voile-rotation="90" data-bq-voile-x="0.25"`, un pan vertical à droite du texte.
- Satin : `data-bq-voile-contraste="0.55" data-bq-voile-amplitude="0.7"`, reflets doux.
- Sur la page : `data-bq-voile-fond="transparent"`, le canvas ne peint que le voile et son ombre.

## Accessibilité et mouvement réduit

Fond décoratif : le canvas est `aria-hidden` et ne capte aucun clic. Avec
`prefers-reduced-motion: reduce`, une seule image fixe est dessinée (l'instant
`data-bq-voile-instant`), sans boucle, sans suivi du pointeur, et `progres` ne la fait pas bouger.
Le métal et le verre mêlent zones claires et sombres : un texte posé directement dessus ne tient
pas 4,5:1 partout. Le poser sur une plaque opaque, ou placer la pièce à côté du texte avec
`data-bq-voile-x`.

## Performance

Un triangle plein cadre, sept évaluations du champ de plis par pixel du voile, rien hors du voile, sans texture. La boucle rAF s'arrête hors écran (IntersectionObserver), onglet caché, sous pilote
externe et en mouvement réduit. Rendu limité à 1,5 fois la densité de l'écran ; sur mobile,
`data-bq-voile-qualite="0.6"` allège nettement sans que l'œil le voie sur des formes aussi douces.
Sans WebGL, un canvas 2D dessine une version simplifiée (mêmes formes, reflets en dégradés) ; si
aucun canvas ne répond, ou sans JS, le dégradé CSS du conteneur reste. `destroy()` retire
observers, écouteurs, boucle et canvas, et libère le contexte WebGL.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function VoileChrome(props) {
  const ref = useRef(null);
  useEffect(() => {
    const piece = window.BQ.voileChrome.init(ref.current);
    return () => piece.destroy();
  }, []);
  return <div ref={ref} data-bq-voile-chrome="" {...props} />;
}

// <VoileChrome data-bq-voile-teinte="#f3c56e" />
```

Charger `voile-chrome.js` avec `next/script` (`strategy="afterInteractive"`) ou l'importer dans le
composant client. Les props `data-bq-voile-*` passent telles quelles et sont relues à chaud : un
état React qui change un attribut suffit à régler la pièce.
