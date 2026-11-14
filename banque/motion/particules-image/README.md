# Particules d'image

## Ce que ça fait

Une image est échantillonnée sur une grille et devient des milliers de points. Avec la progression
(scroll, ou `progres(p)`), les points partent d'un nuage dispersé et se rassemblent pour former
l'image, puis se dispersent à nouveau en sortie.

## Quand s'en servir / quand l'éviter

- Oui : une image forte par page (ouverture, portrait, objet, logo), un visuel qui doit « arriver »
  plutôt qu'apparaître ; une trame à l'encre du thème sur un portrait ou un pictogramme.
- Non : une galerie (une seule instance visible à la fois suffit) ; une photo dont le détail fin
  compte dès la première seconde ; plus de deux instances par page sur mobile.

## Intégration

```html
<link rel="stylesheet" href="particules-image.css">
<script src="particules-image.js" defer></script>

<figure class="bq-particules" data-bq-particules>
  <img src="atelier-1280.jpg"
       srcset="atelier-640.jpg 640w, atelier-1280.jpg 1280w" sizes="(min-width: 900px) 60vw, 100vw"
       width="1920" height="1280" alt="Ce que la photo montre, pour ce site" decoding="async">
</figure>
```

L'image est une vraie balise `img` (ou `picture`) : sans script, c'est elle qu'on voit. Le cadre
réserve son ratio (`--bq-particules-ratio`), le recadrage suit `data-bq-point`. Le canvas déborde
du cadre pour laisser de la place au nuage ; en largeur il s'arrête au bord de la page, donc aucun
défilement horizontal. En hauteur il passe par-dessus les voisins sans capter de clic.

Seule, la pièce suit sa traversée de l'écran : formée entre 10 % et 42 % de la traversée, défaite
entre 66 % et 95 % (`data-bq-particules-plage`). Évènement émis sur la racine :
`bq:particules:pret` (`{ points, mode }`).

Deux rendus, choisis tout seuls :

- `points` : les couleurs sont lues dans l'image, points ronds ou carrés ;
- `mosaique` : le navigateur interdit de lire les pixels (image d'une autre origine sans CORS, ou
  page ouverte en `file://`). Chaque point est alors un petit carreau de l'image. Mêmes
  trajectoires, mais carrés uniquement et couleurs de l'image uniquement.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-particules-densite` | `1` | 1 = un point tous les 6 px ; 2 = deux fois plus serré |
| `data-bq-particules-taille` | `0.72` | diamètre d'un point, en part du pas de la grille (1 = ils se touchent) |
| `data-bq-particules-dispersion` | `1` | étendue du nuage de départ |
| `data-bq-particules-couleur` | `image` | `image`, `theme` (couleur du texte, points plus gros dans les zones denses) ou une couleur CSS |
| `data-bq-particules-forme` | `rond` | `rond` ou `carre` |
| `data-bq-particules-max` | `16000` (bureau), `6000` (mobile) | plafond de points ; au-delà la grille s'élargit |
| `data-bq-particules-fondu` | `0.88 1` | plage où l'image nette reprend la main ; `non` pour garder les points |
| `data-bq-particules-plage` | `0.1 0.42 0.66 0.95` | seule : formation puis dispersion, en part de la traversée ; deux valeurs = pas de sortie |
| `data-bq-particules-debord` | `0.3` | marge du canvas autour du cadre, en part de son grand côté (480 px au plus) |
| `data-bq-particules-tourbillon` | `0.9` | courbure des trajectoires, en radians |
| `data-bq-particules-flottement` | `1` | dérive lente du nuage ; `0` : aucun dessin tant que la progression ne bouge pas |
| `data-bq-particules-nuage` | `0.6` | opacité des points dispersés |
| `data-bq-particules-dpr` | `1.5` | densité d'écran maximale du canvas |
| `--bq-particules-ratio` | `3 / 2` | ratio du cadre |
| `--bq-particules-couleur` | `--c-texte` | encre du mode `theme` |
| `--bq-particules-z` | `1` | empilement du canvas |
| `data-bq-point="30% 60%"` | `50% 50%` | point d'intérêt du recadrage |
| `data-bq-pilote="externe"` | absent | attend `progres(p, sortie)` |

`BQ.particules.init(racine, { pilote, densite, taille, dispersion, couleur, forme, max, fondu,
plage, debord, tourbillon, flottement, nuage, dpr })` renvoie `{ destroy, progres(p, sortie), etat() }`.
Un attribut modifié à chaud reconstruit les points.

## Variantes

- Trame d'imprimeur : `data-bq-particules-couleur="theme" data-bq-particules-fondu="non"`.
- Dans une scène épinglée : `data-bq-scene="0.2 0.5" data-bq-scene-sortie="0.7 0.85" data-bq-scene-piece`.
  La scène donne l'entrée et la sortie ; la pièce coupe son propre suivi du scroll.
- Pixels : `data-bq-particules-forme="carre" data-bq-particules-taille="1"`.

## Accessibilité et mouvement réduit

Avec `prefers-reduced-motion: reduce`, ou sans JS : l'image finale, directement, sans canvas. Le
canvas est décoratif (`aria-hidden`), l'`alt` de l'image reste la description. Une image qui ne
charge pas laisse la teinte d'attente du cadre.

## Performance

Mobile (écran étroit ou pointeur grossier) : 6000 points au plus, 16000 ailleurs. Les points sont
écrits dans un tampon de pixels (un seul `putImageData` par image), le canvas est limité à 1,5 fois
la densité de l'écran et à 4,6 millions de pixels. La boucle s'arrête hors écran, onglet caché, et
ne redessine rien quand l'image est formée. Mesure indicative (poste de bureau, Chromium, écran
144 Hz) : 15965 points sur un canvas de 1264 x 1191 px redessiné à chaque image, 144 images par
seconde, pire image à 8 ms. Non mesuré sur un vrai téléphone.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Particules({ src, alt }) {
  const ref = useRef(null);
  useEffect(() => {
    const p = window.BQ.particules.init(ref.current);
    return () => p.destroy();
  }, [src]);
  return (
    <figure ref={ref} className="bq-particules" data-bq-particules>
      {/* une balise img simple : next/image ajoute un srcset que la pièce sait lire aussi */}
      <img src={src} alt={alt} width={1920} height={1280} decoding="async" />
    </figure>
  );
}
```

## Limites

- Image d'une autre origine : servir l'image depuis le même domaine, ou avec `crossorigin="anonymous"`
  et les en-têtes CORS, pour garder le rendu en points (sinon : mosaïque).
- Le mode `theme` et les points ronds demandent la lecture des pixels : indisponibles en mosaïque.
- Pas de WebGL : tout est calculé sur le processeur. Le plafond par défaut (16000 points) est celui
  qui a été mesuré ; `data-bq-particules-max` permet de monter, à vérifier sur les machines visées.

## La démo

En `file://`, `demo.html` redessine le visuel du socle dans un canvas et le donne aux images en
data-URI, pour montrer le rendu en points malgré l'interdit de lecture. Cette colle ne fait pas
partie de la pièce.
