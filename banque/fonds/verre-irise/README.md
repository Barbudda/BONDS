# Verre irisé

## Ce que ça fait

Des nappes de verre nacré flottent sur le fond : elles ondulent, vrillent lentement et se
chevauchent, et leur tranche s'irisation comme une couche mince (la teinte tourne avec la pente de la
surface). Tout est calculé dans un shader WebGL : aucune vidéo, aucune image, et chaque aspect se
règle par attribut.

Média proche : media/abstraits-animes/verre-irise-anime.mp4 (image source `media/abstrait/verre-irise.png`). La vidéo donne un rendu plus riche mais figé ; cette pièce donne le même esprit, réglable et sans fichier.

## Quand s'en servir / quand l'éviter

- Oui : un hero clair et calme (soin, architecture, verrerie, cabinet, studio), une section
  d'ouverture sans photo, derrière un titre court posé sur une plaque.
- Non : derrière un long texte sans plaque ; à plusieurs endroits de la même page (un seul fond
  animé à la fois à l'écran) ; sur un site où l'irisé n'a aucun rapport avec le métier.

## Intégration

```html
<link rel="stylesheet" href="verre-irise.css">
<script src="verre-irise.js" defer></script>

<section style="position: relative; isolation: isolate; overflow: hidden">
  <div data-bq-verre-irise></div>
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
`data-bq-verre-course` secondes sur la course. Sans pilote, `progres` décale la boucle qui continue
de tourner. Avec `data-bq-pilote="externe"` (ou dans une scène épinglée, `data-bq-scene-piece`),
la boucle est coupée et seul `progres` fait bouger la pièce : remonter la page rembobine.

```html
<section class="bq-scene" data-bq-scene data-bq-scene-hauteur="320">
  <div class="bq-scene__cadre">
    <div data-bq-verre-irise data-bq-scene="0 1" data-bq-scene-piece data-bq-scene-garde data-bq-verre-course="12"></div>
    …
  </div>
</section>
```

Hors scène : `el.bqPilote.progres(p)` depuis le code du site, avec `data-bq-pilote="externe"`.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-verre-teinte` ou `--bq-verre-teinte` | `#ffffff` | teinte de base du verre : n'importe quelle couleur CSS |
| `data-bq-verre-fond` ou `--bq-verre-fond` | `--c-fond` | couleur de fond ; `transparent` pose les nappes sur la page |
| `data-bq-verre-irisation` | `1` | force de l'irisation, de 0 (verre dépoli neutre) à 2 |
| `data-bq-verre-epaisseur` | `1.6` | épaisseur du film : plus elle monte, plus les teintes défilent vite sur la surface |
| `data-bq-verre-nappes` | `4` | nombre de nappes, de 1 à 6 |
| `data-bq-verre-direction` | `-14` | orientation de l'ensemble, en degrés |
| `data-bq-verre-x` / `-y` | `0` / `0` | position de l'ensemble, en fraction du cadre (0,5 : bord droit ou bas) |
| `data-bq-verre-echelle` | `1` | taille de l'ensemble |
| `data-bq-verre-amplitude` | `1` | cintrage des nappes ; `0` : feuilles droites |
| `data-bq-verre-opacite` | `0.4` | densité du verre (0 : il ne reste que les tranches) |
| `data-bq-verre-ombre` | `0.03` | ombre portée de chaque nappe |
| `data-bq-verre-vitesse` | `1` | vitesse du mouvement ; `0` fige |
| `data-bq-verre-suivi` | `0` | de 0 à 1 : les nappes glissent en parallaxe avec le pointeur |
| `data-bq-verre-instant` | `9` | instant affiché au départ et en mouvement réduit |
| `data-bq-verre-course` | `6` | secondes de mouvement parcourues quand `progres` va de 0 à 1 |
| `data-bq-verre-qualite` / `-dpr` | `1` / `1.5` | échelle de rendu et densité d'écran maximale |
| `data-bq-verre-rendu` | `auto` | `2d` force le canvas 2D, `css` le dégradé seul |
| `data-bq-pilote="externe"` | absent | coupe la boucle : seul `progres(p)` fait avancer les nappes |
| `--bq-verre-z` | `-1` | empilement |

Les attributs sont relus à chaud (MutationObserver). `BQ.verreIrise.init(racine, options)` accepte
les mêmes réglages en options (`x`, `y`, `echelle`, `direction`, `nappes`, `amplitude`, `irisation`, `epaisseur`, `opacite`, `ombre`, `vitesse`, `instant`, `course`, `suivi`, `qualite`, `dpr`, `teinte`, `fond`, `rendu`, `pilote`) et renvoie `{ destroy, progres(p), instances }`.

## Variantes

Recettes de couleurs prêtes (les boutons du panneau de la démo) :

| Recette | Attributs |
|---|---|
| Nacre | `data-bq-verre-teinte="#ffffff" data-bq-verre-fond="#f3efe6"` |
| Argent | `data-bq-verre-teinte="#eef1f4" data-bq-verre-fond="#dde0e5" data-bq-verre-irisation="0.5" data-bq-verre-opacite="0.6"` |
| Or | `data-bq-verre-teinte="#f8e3ae" data-bq-verre-fond="#f3ead8" data-bq-verre-irisation="0.6" data-bq-verre-opacite="0.6"` |
| Cuivre | `data-bq-verre-teinte="#f3c4ae" data-bq-verre-fond="#f1e4dc" data-bq-verre-irisation="0.6" data-bq-verre-opacite="0.6"` |
| Nuit | `data-bq-verre-teinte="#b9c6f0" data-bq-verre-fond="#0c0e16" data-bq-verre-irisation="1.4" data-bq-verre-opacite="0.3"` |

- Une seule feuille : `data-bq-verre-nappes="1" data-bq-verre-echelle="1.6"`.
- Tranches seules : `data-bq-verre-opacite="0"`, il ne reste que des filets irisés.
- Vertical : `data-bq-verre-direction="76" data-bq-verre-x="0.22"`, des lames debout à droite du texte.
- Dépoli neutre : `data-bq-verre-irisation="0"`, du verre blanc sans couleur.
- Sur la page : `data-bq-verre-fond="transparent"`, le canvas ne peint que les nappes et leur ombre.

## Accessibilité et mouvement réduit

Fond décoratif : le canvas est `aria-hidden` et ne capte aucun clic. Avec
`prefers-reduced-motion: reduce`, une seule image fixe est dessinée (l'instant
`data-bq-verre-instant`), sans boucle, sans suivi du pointeur, et `progres` ne la fait pas bouger.
Le métal et le verre mêlent zones claires et sombres : un texte posé directement dessus ne tient
pas 4,5:1 partout. Le poser sur une plaque opaque, ou placer la pièce à côté du texte avec
`data-bq-verre-x`.

## Performance

Un triangle plein cadre, une boucle de six nappes au plus par pixel, sans texture. La boucle rAF s'arrête hors écran (IntersectionObserver), onglet caché, sous pilote
externe et en mouvement réduit. Rendu limité à 1,5 fois la densité de l'écran ; sur mobile,
`data-bq-verre-qualite="0.6"` allège nettement sans que l'œil le voie sur des formes aussi douces.
Sans WebGL, un canvas 2D dessine une version simplifiée (mêmes formes, reflets en dégradés) ; si
aucun canvas ne répond, ou sans JS, le dégradé CSS du conteneur reste. `destroy()` retire
observers, écouteurs, boucle et canvas, et libère le contexte WebGL.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function VerreIrise(props) {
  const ref = useRef(null);
  useEffect(() => {
    const piece = window.BQ.verreIrise.init(ref.current);
    return () => piece.destroy();
  }, []);
  return <div ref={ref} data-bq-verre-irise="" {...props} />;
}

// <VerreIrise data-bq-verre-teinte="#eef1f4" />
```

Charger `verre-irise.js` avec `next/script` (`strategy="afterInteractive"`) ou l'importer dans le
composant client. Les props `data-bq-verre-*` passent telles quelles et sont relues à chaud : un
état React qui change un attribut suffit à régler la pièce.
