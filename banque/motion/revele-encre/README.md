# Révélé à l'encre

## Ce que ça fait

Deux images superposées. Le pointeur laisse une traînée de taches d'encre qui grandissent, se
rejoignent, puis s'effacent lentement : dans les taches, on voit la seconde image. Au tactile, la
tache part d'un point et gagne tout le cadre avec le scroll.

## Quand s'en servir / quand l'éviter

- Oui : un avant / après (restauration, chantier, retouche), un objet et son intérieur, un croquis
  et la pièce finie, deux saisons d'un même lieu.
- Non : deux images sans rapport entre elles ; une comparaison précise (préférer un curseur
  avant / après, qui se positionne) ; plus de deux instances visibles à la fois.

## Intégration

```html
<link rel="stylesheet" href="revele-encre.css">
<script src="revele-encre.js" defer></script>

<figure class="bq-encre" data-bq-encre data-bq-encre-libelle="Voir après travaux">
  <div class="bq-encre__cadre">
    <img src="avant.jpg" width="1800" height="1200" alt="La façade avant travaux">
    <img class="bq-encre__dessus" src="apres.jpg" width="1800" height="1200" alt="La façade après travaux">
  </div>
  <figcaption>Crédit ou légende</figcaption>
</figure>
```

La première image se voit, la seconde (`.bq-encre__dessus`, ou la deuxième `img` du cadre) est
découverte. Les deux sont de vraies balises, cadrées en `object-fit: cover`, point d'intérêt par
`data-bq-point`. Le script ajoute un canvas et un bouton (`.bq-encre__bascule`) dans le cadre ; on
peut écrire le bouton soi-même dans le balisage, il est alors repris tel quel.

Le masque est fabriqué par la pièce : des taches douces additionnées dans un petit canvas,
modulées par un bruit fixe, puis passées par un seuil. C'est ce qui donne des bords irréguliers
qui fusionnent, avec un liseré d'encre et quelques gouttelettes. Seul ce petit canvas est lu en
pixels : les images sont seulement dessinées, donc la pièce marche en `file://` et avec des
images d'une autre origine.

Évènement émis sur la racine : `bq:encre:bascule` (`{ ouvert }`).

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-encre-taille` | `130` | rayon d'une tache, en px (un tiers du petit côté au plus) |
| `data-bq-encre-duree` | `2600` | durée de vie d'une tache, en ms ; plus long = traînée plus longue |
| `data-bq-encre-mode` | `auto` | `survol`, `scroll`, ou `auto` (survol à la souris, scroll au tactile) |
| `data-bq-encre-origine="50% 70%"` | `50% 55%` | point de départ de la grande tache (scroll, bouton, pilote) |
| `data-bq-encre-lisere` | `oui` | `non` : pas de liseré d'encre au bord des taches |
| `data-bq-encre-libelle` | `Voir l'autre image` | texte du bouton créé par le script |
| `--bq-encre-couleur` | `--c-texte` | couleur du liseré |
| `--bq-encre-ratio` | `3 / 2` | ratio du cadre |
| `--bq-encre-rayon` | `0` | arrondi du cadre |
| `--bq-encre-bouton-x`, `-y` | `--e-3` | position du bouton depuis le coin bas gauche du cadre |
| `--bq-encre-z` | `1` | empilement du canvas |
| `data-bq-pilote="externe"` | absent | `progres(p)` fait grandir la grande tache ; le survol reste actif |

`BQ.encre.init(racine, { pilote, mode, taille, duree, origine, lisere, libelle })` renvoie
`{ destroy, progres(p), basculer(ouvert?), etat() }`.

## Variantes

- Traînée courte et nerveuse : `data-bq-encre-taille="80" data-bq-encre-duree="1200"`.
- Dans une scène épinglée : `data-bq-scene="0.3 0.6" data-bq-scene-piece`, la tache gagne le cadre
  sur cette plage.
- Sans liseré, pour deux photos très proches : `data-bq-encre-lisere="non"`.

## Accessibilité et mouvement réduit

- Clavier : le bouton bascule l'image entière (`aria-pressed`), focus visible. Les deux images
  gardent leur `alt` et restent dans l'arbre d'accessibilité, canvas en `aria-hidden`.
- `prefers-reduced-motion: reduce` : pas de canvas, un fondu simple entre les deux images, au
  survol et au bouton.
- Sans JS : fondu au survol seulement. La seconde image n'est alors pas atteignable au clavier :
  si son contenu est essentiel, le redire dans la légende.
- Tactile : le cadre laisse le défilement vertical (`touch-action: pan-y`) ; un appui pose une
  tache, le scroll fait le reste.

## Performance

Le champ est calculé à un quart de la résolution (80000 pixels au plus) : une lecture et deux
écritures par image, puis deux `drawImage`. La seconde image est recadrée une fois dans un canvas
tampon. Aucune boucle au repos en mode survol : elle démarre au premier mouvement et s'arrête
quand la dernière tache a séché ; hors écran et onglet caché, tout est arrêté. Canvas limité à
1,5 fois la densité de l'écran.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function ReveleEncre({ avant, apres }) {
  const ref = useRef(null);
  useEffect(() => {
    const e = window.BQ.encre.init(ref.current);
    return () => e.destroy();
  }, [avant.src, apres.src]);
  return (
    <figure ref={ref} className="bq-encre" data-bq-encre>
      <div className="bq-encre__cadre">
        <img src={avant.src} alt={avant.alt} width={1800} height={1200} />
        <img className="bq-encre__dessus" src={apres.src} alt={apres.alt} width={1800} height={1200} />
      </div>
    </figure>
  );
}
```

## Limites

- Les bords sont calculés à basse résolution puis agrandis : ils restent légèrement doux (4 px
  environ), ce qui va à l'encre mais pas à un détourage net.
- Pas de vidéo dans cette version, deux images seulement.
- 110 taches vivantes au plus : un geste très long efface le début de sa traînée un peu plus tôt.

## La démo

La première toile de `demo.html` utilise deux fois la même image : celle du dessous est jaunie par
un filtre CSS de la démo. Sur un vrai site, ce sont deux photos.
