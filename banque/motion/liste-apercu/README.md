# Liste à aperçu flottant

## Ce que ça fait

Une liste de projets ou de prestations en grandes lignes de texte : au survol d'une ligne, un
aperçu flottant suit le curseur avec inertie et change d'image d'une ligne à l'autre. Au clavier,
l'aperçu se pose à côté de la ligne qui a le focus.

## Quand s'en servir / quand l'éviter

- Oui : index de projets d'un portfolio, liste de prestations, carte de plats ou de thés quand le
  texte prime et que l'image vient en complément.
- Non : quand l'image est l'information principale (préférer une grille), pour plus d'une douzaine
  de lignes, quand les lignes font moins de 48 px de haut (l'aperçu clignote d'une ligne à
  l'autre).

## Intégration

```html
<link rel="stylesheet" href="liste-apercu.css">
<script src="liste-apercu.js" defer></script>

<ul class="bq-apercu" data-bq-apercu>
  <li>
    <a class="bq-apercu__ligne" href="/prestations/lavage">
      <span class="bq-apercu__titre">Lavage à la main</span>
      <span class="bq-apercu__detail">une demi-journée</span>
      <span class="bq-apercu__visuel">
        <img src="lavage-160.jpg"
             srcset="lavage-160.jpg 160w, lavage-400.jpg 400w, lavage-720.jpg 720w"
             sizes="72px"
             width="720" height="900" alt="" data-bq-point="40% 55%"
             loading="lazy" decoding="async">
      </span>
    </a>
  </li>
  …
</ul>
```

Une photo par ligne, dans `.bq-apercu__visuel` (`<img>`, `<picture>` ou vidéo muette). Elle sert
deux fois : en vignette dans la ligne (tactile, sans JS) et en grand dans l'aperçu flottant. Le
titre de la ligne dit déjà de quoi il s'agit : `alt=""`. Une ligne sans visuel affiche un aperçu
vide de la couleur `--bq-photo-teinte`.

### Avec vos photos

- **Tailles** : trois largeurs suffisent, 160 px (vignette de 72 px en 2x), 400 et 720 px (aperçu
  de 200 à 340 px, en 1x et 2x). Le `sizes="72px"` du balisage vaut pour la vignette ; le script
  pose lui-même `sizes` à la largeur de l'aperçu sur ses copies. Compter 30 à 60 ko pour le 720.
- **Préchargement** : rien n'est chargé pour l'aperçu tant que la souris n'est pas entrée dans la
  liste (ou qu'une ligne n'a pas le focus). À ce moment, toutes les photos de la liste sont
  demandées et décodées en tâche de fond. Garder `loading="lazy"` sur les vignettes : sur
  ordinateur elles sont masquées par le script, et celles qui sont sous le premier écran ne sont
  alors jamais téléchargées.
- **Bascule sans flash** : en passant d'une ligne à l'autre, la photo précédente reste affichée
  tant que la suivante n'est pas décodée, puis la nouvelle fond par-dessus. On ne voit jamais le
  fond de l'aperçu entre deux photos, ni une photo à moitié chargée.
- **Cadrage** : toutes les photos sont recadrées au même ratio (`--bq-apercu-ratio`, 4:5 par
  défaut). `data-bq-point="40% 55%"` sur l'image garde le sujet, en vignette comme en aperçu.
- **Combien** : une par ligne, une douzaine de lignes au plus. Une photo qui échoue laisse la
  teinte, sans icône cassée.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-apercu-inertie` | `0.14` | suivi du curseur : plus bas, plus de retard (0.02 à 1) |
| `data-bq-apercu-decalage` | `24` | écart en px entre le curseur et l'aperçu |
| `data-bq-apercu-rotation` | `4` | inclinaison maximale en degrés pendant le déplacement (0 pour aucune) |
| `--bq-apercu-largeur` | `clamp(200px, 24vw, 340px)` | largeur de l'aperçu flottant |
| `--bq-apercu-ratio` | `4 / 5` | proportions de l'aperçu et des vignettes |
| `--bq-apercu-rayon` | `var(--r-m)` | arrondi de l'aperçu |
| `--bq-apercu-vignette` | `72px` | largeur de la vignette en ligne (tactile, sans JS) |
| `--bq-apercu-marge` | `var(--e-5)` | marge verticale d'une ligne |
| `--bq-apercu-retrait` | `0.45` | opacité des lignes non survolées |
| `--bq-apercu-z` | `40` | niveau d'empilement de l'aperçu |
| `data-bq-point` (sur une image) | `50% 50%` | point d'intérêt gardé dans la vignette et dans l'aperçu |
| `--bq-photo-teinte` | `var(--c-surface-2)` | fond de la vignette et de l'aperçu pendant le chargement ou après un échec |

Les trois premiers existent aussi en options : `BQ.apercu.init(el, { inertie, decalage, rotation })`.
`--bq-apercu-largeur`, `--bq-apercu-ratio`, `--bq-apercu-rayon`, `--bq-photo-teinte` et `--bq-apercu-z` se posent sur
`:root` (l'aperçu est créé dans `<body>`, hors de la liste).

## Variantes

- Paysage : `:root { --bq-apercu-ratio: 3 / 2; --bq-apercu-largeur: 380px; }`.
- Sans inclinaison, suivi serré : `data-bq-apercu-rotation="0" data-bq-apercu-inertie="0.3"`.
- Sans effacement des autres lignes : `--bq-apercu-retrait: 1`.

## Accessibilité et mouvement réduit

Les lignes sont de vrais liens, l'aperçu est décoratif (`aria-hidden`, aucun clic capté). Au
clavier, l'aperçu apparaît posé à droite de la ligne focalisée et suit le défilement. Avec
`prefers-reduced-motion: reduce`, il ne suit plus le curseur : il se pose à côté de la ligne
survolée, sans transition. Au tactile et sans JS, chaque ligne garde sa vignette.

## Performance

La boucle `requestAnimationFrame` n'écrit qu'un `transform` et s'arrête quand l'aperçu a rejoint
le curseur ou qu'il est masqué. Les dimensions de l'aperçu sont lues à l'entrée dans la liste, pas
pendant le suivi. Écouteurs délégués sur la liste, aucun par ligne. Les photos de l'aperçu sont
demandées au premier survol, à la bonne largeur, et décodées avant d'être montrées. Si les photos
des lignes changent, émettre `bq:photos` sur `document` : les copies suivent.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function ListeApercu({ lignes }) {
  const ref = useRef(null);
  useEffect(() => {
    const a = window.BQ.apercu.init(ref.current);
    return () => a.destroy();
  }, [lignes]);
  return (
    <ul ref={ref} className="bq-apercu" data-bq-apercu>
      {lignes.map((l) => (
        <li key={l.href}>
          <a className="bq-apercu__ligne" href={l.href}>
            <span className="bq-apercu__titre">{l.titre}</span>
            <span className="bq-apercu__visuel">
              <img src={l.image} srcSet={l.srcSet} sizes="72px" width={720} height={900} alt="" loading="lazy" decoding="async" />
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
```

Les visuels sont clonés à l'initialisation : garder `lignes` dans les dépendances de l'effet.
