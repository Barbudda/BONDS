# Curseur suiveur

## Ce que ça fait

Remplace le curseur par un point exact et un anneau qui le suit avec un léger retard. L'anneau
s'ouvre sur les liens et devient un disque à étiquette (« Voir », « Ouvrir ») sur les médias que
vous désignez.

## Quand s'en servir / quand l'éviter

- Oui : portfolio, site vitrine très visuel, galerie où l'étiquette « Voir » apporte une
  information (ce bloc est cliquable).
- Non : boutique, formulaire long, outil ou tableau de bord, site destiné à un public peu à l'aise
  avec la souris. Le curseur natif est un repère d'accessibilité : le remplacer doit rester un
  choix assumé, pas un réflexe. Dans le doute, garder le natif (`data-bq-curseur-natif="garde"`).

## Intégration

```html
<link rel="stylesheet" href="curseur-suiveur.css">
<script src="curseur-suiveur.js" defer></script>

<body data-bq-curseur>
  <!-- Photo par photo -->
  <a href="/projets/table" data-bq-curseur="voir">
    <span class="bq-curseur__photo" data-bq-point="50% 60%">
      <img src="table-800.jpg"
           srcset="table-480.jpg 480w, table-800.jpg 800w, table-1400.jpg 1400w"
           sizes="(min-width: 700px) 55vw, 100vw"
           width="1400" height="933" alt="Table de ferme en chêne, 2,40 m"
           loading="lazy" decoding="async">
    </span>
  </a>

  <!-- Ou toute une galerie d'un coup -->
  <ul data-bq-curseur-photos>
    <li><a href="/projets/banc"><img src="banc-480.jpg" width="480" height="480" alt="Banc d'entrée" loading="lazy" decoding="async"> Banc d'entrée</a></li>
    <li><a href="/projets/bibliotheque"><img src="…" width="480" height="480" alt="…" loading="lazy" decoding="async"> Bibliothèque</a></li>
  </ul>
</body>
```

L'attribut sans valeur active la pièce sur la zone (le plus souvent `<body>`). Les éléments du
curseur sont créés par le script, rien d'autre à écrire.

### Avec vos photos

- **État « voir » automatique** : `data-bq-curseur-photos` sur `<body>` ou sur une zone (une
  galerie, une liste de projets) donne l'état « voir » à toute `<img>`, `<picture>` ou `<video>`
  placée dans un lien ou un bouton. Pas d'attribut à répéter sur chaque photo, y compris celles
  qui arrivent plus tard (CMS, pagination). La valeur de l'attribut change le libellé :
  `data-bq-curseur-photos="Ouvrir"`. Une photo sans lien garde le curseur ordinaire : l'étiquette
  ne promet jamais un clic qui n'existe pas.
- **Cadre fourni** : `.bq-curseur__photo` réserve le ratio (`--bq-curseur-ratio`), recadre en cover
  sur `data-bq-point`, montre `--bq-photo-teinte` pendant le chargement et cache une image en
  échec. Facultatif : l'état « voir » marche sur n'importe quelle image.
- **Lisibilité** : le disque à étiquette est opaque (fond `--bq-curseur-etiquette-fond`), il reste
  lisible sur toutes les photos. L'anneau simple, lui, se perd sur une photo sombre : ajouter
  `data-bq-curseur-fusion` sur l'hôte si le site a beaucoup de photos foncées.
- **Poids** : la pièce ne charge rien. Garder `loading="lazy"` et un `sizes` juste sur les photos.
- L'`alt` de la photo ou l'`aria-label` du lien dit où mène le clic : l'étiquette « Voir » est
  décorative et invisible aux lecteurs d'écran.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-curseur` (sans valeur) | absent | active le curseur dans cette zone |
| `data-bq-curseur="voir"` | absent | état « étiquette » sur cet élément, libellé « Voir » |
| `data-bq-curseur-texte` | `Voir` pour l'état `voir` | libellé de l'étiquette |
| `data-bq-curseur-photos` (hôte ou zone) | absent | état « voir » automatique sur les photos et vidéos placées dans un lien ; sa valeur est le libellé |
| `BQ.curseur.init(el, { photos: true })` | `false` | même chose pour tout l'hôte, en option (`"Ouvrir"` pour changer le libellé) |
| `--bq-curseur-ratio` | `4 / 3` | ratio réservé du cadre `.bq-curseur__photo` |
| `data-bq-point` (cadre `.bq-curseur__photo` ou image) | `50% 50%` | point d'intérêt de la photo |
| `--bq-photo-teinte` | `var(--c-surface-2)` | couleur du cadre photo pendant le chargement et en cas d'échec |
| `data-bq-curseur="natif"` | absent | rend le curseur natif sur cet élément et ses enfants |
| `data-bq-curseur-lissage` (sur l'hôte) | `0.18` | retard de l'anneau : plus bas, plus de retard (0.02 à 1) |
| `data-bq-curseur-natif="garde"` (sur l'hôte) | absent | le curseur natif reste visible, seul l'anneau suit |
| `data-bq-curseur-fusion` (sur l'hôte) | absent | `mix-blend-mode: difference`, lisible sur clair et sombre |
| `--bq-curseur-taille` | `36px` | diamètre de l'anneau |
| `--bq-curseur-point` | `6px` | diamètre du point |
| `--bq-curseur-couleur` | `var(--c-texte)` | couleur du point et de l'anneau |
| `--bq-curseur-echelle-lien` | `1.5` | agrandissement de l'anneau sur un lien |
| `--bq-curseur-echelle-etiquette` | `2.2` | agrandissement du disque à étiquette |
| `--bq-curseur-etiquette-fond` | `var(--c-accent)` | fond du disque à étiquette |
| `--bq-curseur-etiquette-texte` | `var(--c-accent-texte)` | couleur du libellé |
| `--bq-curseur-z` | `9999` | niveau d'empilement |

Les variables se posent sur `.bq-curseur` ou sur `:root`.

## Variantes

- Anneau seul, curseur natif conservé : `<body data-bq-curseur data-bq-curseur-natif="garde">`.
  C'est la version la plus sûre.
- Fusion : `<body data-bq-curseur data-bq-curseur-fusion>` pour un site qui alterne sections
  claires et sombres.
- État maison : `data-bq-curseur="glisser" data-bq-curseur-texte="Glisser"` sur un carrousel. La
  classe `bq-curseur--glisser` est posée sur le curseur, à styler si besoin.

## Accessibilité et mouvement réduit

Le curseur natif n'est masqué qu'après un premier mouvement de vraie souris, et jamais sur les
champs, zones éditables, listes déroulantes et iframes. Au tactile, au stylet et au clavier, rien
ne change. Avec `prefers-reduced-motion: reduce`, la pièce ne s'active pas : curseur natif seul. Le
curseur créé est `aria-hidden` et ne reçoit aucun événement (`pointer-events: none`).

## Performance

Deux éléments déplacés en `transform` seulement. La boucle `requestAnimationFrame` s'arrête dès que
l'anneau a rejoint le point, et ne tourne donc pas quand la souris est immobile. Les états sont
détectés par délégation (`pointerover` sur le document), sans écouteur par lien.

## Avec React / Next.js

```jsx
"use client";
import { useEffect } from "react";

export function Curseur() {
  useEffect(() => {
    document.body.setAttribute("data-bq-curseur", "");
    const c = window.BQ.curseur.init(document);
    return () => c.destroy();
  }, []);
  return null;
}
```

À monter une fois dans le layout. Les états se lisent à chaque survol : pas besoin de relancer
`init` après un changement de page.
