# Marquee

## Ce que ça fait

Un bandeau de texte ou de logos qui défile sans fin et sans raccord visible, en CSS pur. Le script
facultatif cale la vitesse en pixels par seconde (un bandeau long ne file pas plus vite qu'un
court), duplique la piste à votre place et ajoute une variante poussée par le scroll.

## Quand s'en servir / quand l'éviter

- Oui : produits de saison, liste de prestations, rangée de logos clients, bandeau d'infos
  pratiques, séparateur typographique entre deux sections.
- Non : pour une information que le visiteur doit lire en entier (horaires, promotion avec date),
  plus de deux fois par page, avec du texte long ou sur plusieurs lignes.

## Intégration

```html
<link rel="stylesheet" href="marquee.css">
<script src="marquee.js" defer></script> <!-- facultatif -->

<div class="bq-marquee" data-bq-marquee>
  <ul class="bq-marquee__piste">
    <li>Bar de ligne</li><li>Asperges des Landes</li><li>Agneau de lait</li>
  </ul>
  <ul class="bq-marquee__piste" aria-hidden="true">
    <li>Bar de ligne</li><li>Asperges des Landes</li><li>Agneau de lait</li>
  </ul>
</div>
```

Sans le script, la seconde piste (copie exacte, `aria-hidden="true"`) doit être dans le HTML et la
vitesse se règle par `--bq-marquee-duree`. Avec le script, une seule piste suffit. Si la copie
contient des liens et que vous n'utilisez pas le script, leur mettre `tabindex="-1"`.

Bandeau de photos (hauteur fixe, largeurs variables) :

```html
<div class="bq-marquee bq-marquee--photos" data-bq-marquee data-bq-marquee-vitesse="50">
  <ul class="bq-marquee__piste">
    <li class="bq-marquee__photo">
      <img src="salle-520.jpg" srcset="salle-390.jpg 390w, salle-520.jpg 520w, salle-780.jpg 780w"
           sizes="390px" width="780" height="520" alt="La salle, côté baie vitrée"
           loading="lazy" decoding="async">
    </li>
    <li class="bq-marquee__photo">
      <img src="chef-520.jpg" srcset="chef-260.jpg 260w, chef-520.jpg 520w"
           sizes="195px" width="520" height="693" alt="Le chef au passe"
           loading="lazy" decoding="async">
    </li>
    …
  </ul>
</div>
```

### Avec vos photos

- **Hauteur fixe, largeurs variables** : toutes les photos ont la hauteur `--bq-marquee-hauteur`
  et gardent leurs proportions, paysages et portraits mélangés, sans recadrage. Les attributs
  `width` et `height` sont indispensables ici : ils réservent la largeur de chaque photo avant son
  chargement, sinon la piste change de longueur en route et le raccord saute.
- **Même largeur pour toutes** : ajouter `bq-marquee__photo--cadre` sur les `<li>` et régler
  `--bq-marquee-ratio` (4:5 par défaut). Les photos sont alors recadrées en cover ;
  `data-bq-point="70% 50%"` garde le sujet.
- **Doublons** : la copie de la piste est `aria-hidden`, et le script vide les `alt` de ses
  photos. Sans le script, écrire la copie à la main avec `alt=""` sur chaque image, et les mêmes
  fichiers dans le même ordre.
- **Poids conseillé** : la hauteur affichée fait 140 à 260 px. Fournir chaque photo à 260 et
  520 px de haut (20 à 45 ko pièce) ; `sizes` vaut la largeur affichée, soit hauteur x ratio
  (390 px pour un 3:2, 195 px pour un 3:4).
- **Combien** : 6 à 10 photos, assez pour dépasser la largeur d'un grand écran (compter au moins
  2000 px de piste). En dessous, la piste les espace pour remplir la largeur.
- **Préchargement** : garder `loading="lazy"`. Le script demande toutes les photos, copie
  comprise, dès que le bandeau approche de l'écran : aucune n'entre dans le champ sans être
  chargée. En attendant, chaque cadre montre `--bq-photo-teinte` ; une photo en échec laisse la
  teinte à sa place.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-marquee-duree` | `40s` | durée d'un tour (sans script ; le script la calcule) |
| `--bq-marquee-ecart` | `var(--e-6)` = 40px | espace entre les éléments et entre les deux pistes |
| `--bq-marquee-fondu` | `0px` | largeur du fondu sur les bords gauche et droit |
| `data-bq-marquee-sens` | `gauche` | `droite` pour inverser |
| `data-bq-marquee-survol` | pause | `continue` pour ne pas s'arrêter au survol |
| `data-bq-marquee-vitesse` (script) | `60` | vitesse en px/s, indépendante de la longueur |
| `data-bq-marquee-scroll` (script) | absent, `0.6` si présent sans valeur | px de bandeau par px de scroll |
| `data-bq-marquee-bouton="id"` (script) | absent | sur un `<button>` : met en pause le bandeau qui porte cet `id` |
| `BQ.marquee.init(el, { vitesse, scroll })` | `60`, absent | mêmes réglages en options |
| `--bq-marquee-hauteur` | `clamp(140px, 22vw, 260px)` | hauteur des photos de `.bq-marquee--photos` |
| `--bq-marquee-ratio` | `4 / 5` | ratio des cadres `bq-marquee__photo--cadre` (sinon chaque photo garde le sien) |
| `--bq-marquee-rayon` | `var(--r-m)` | arrondi des photos |
| `data-bq-point` (image ou `<li>`) | `50% 50%` | point d'intérêt d'une photo recadrée |
| `--bq-photo-teinte` | `var(--c-surface-2)` | couleur d'un cadre pendant le chargement et en cas d'échec |

## Variantes

- Bandeau de photos : `bq-marquee--photos` et des `<li class="bq-marquee__photo">` ; l'écart par
  défaut passe à 12 px (`--bq-marquee-ecart` pour le changer).
- Sens inverse : `data-bq-marquee-sens="droite"`. Deux bandeaux superposés en sens opposés font un
  bon séparateur.
- Bords fondus : `style="--bq-marquee-fondu: 80px"` (masque, fonctionne sur tous les fonds).
- Lié au scroll : `data-bq-marquee-scroll="0.8"` et une vitesse de base faible
  (`data-bq-marquee-vitesse="30"`, ou `0` pour un bandeau immobile tant qu'on ne défile pas).

## Accessibilité et mouvement réduit

La copie est `aria-hidden` et ses liens sortent de la tabulation : un lecteur d'écran ne lit le
contenu qu'une fois. Le bandeau s'arrête au focus clavier et au survol. Un mouvement automatique de
plus de cinq secondes doit pouvoir être arrêté (WCAG 2.2.2) : si le bandeau porte de l'information,
ajouter le bouton `data-bq-marquee-bouton`. Avec `prefers-reduced-motion: reduce`, le bandeau est
immobile, la copie est masquée et le contenu passe à la ligne.

## Performance

En mode CSS, une seule animation `transform` par piste, gérée par le compositeur, zéro JS par
image. Le script ne mesure la piste qu'au chargement, au chargement de chaque photo et à ses
changements de taille (ResizeObserver) ; sur `bq:photos` il réaligne les photos de la copie. En variante scroll, la boucle `requestAnimationFrame` ne tourne que si le bandeau
est à l'écran (IntersectionObserver), l'onglet visible et le bandeau non en pause ; elle lit la
position de défilement sans écouter `scroll`.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Marquee({ elements, vitesse = 60 }) {
  const ref = useRef(null);
  useEffect(() => {
    const m = window.BQ.marquee.init(ref.current);
    return () => m.destroy();
  }, [elements]);
  return (
    <div ref={ref} className="bq-marquee" data-bq-marquee data-bq-marquee-vitesse={vitesse}>
      <ul className="bq-marquee__piste">
        {elements.map((e) => <li key={e}>{e}</li>)}
      </ul>
    </div>
  );
}
```

`destroy()` retire la copie créée par le script, ce qui évite les doublons au remontage. Sans le
script, rendre deux fois la liste dans le JSX, la seconde avec `aria-hidden="true"`.
