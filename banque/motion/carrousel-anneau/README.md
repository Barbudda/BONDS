# Carrousel en anneau

## Ce que ça fait

Pose une série de visuels sur un anneau 3D en perspective : celui de devant est net et plus grand,
les autres reculent, rapetissent et se floutent. Quand la scène est étroite (mobile), l'anneau
devient une ligne diagonale où les visuels avancent d'un pas, en décalé.

## Quand s'en servir / quand l'éviter

- Oui : 4 à 10 visuels de même nature (planches debout, produits détourés, silhouettes, portraits
  en cadre), en ouverture de page ou de collection. Marche avec des détourés transparents et, avec
  la variante `bq-anneau--cadres`, avec des photos ordinaires.
- Non : plus de 12 visuels (préférer une grille), contenu à lire (texte, tableaux), photos de
  formats très différents sans cadre, deuxième carrousel animé sur le même écran.

## Intégration

```html
<link rel="stylesheet" href="carrousel-anneau.css">
<script src="carrousel-anneau.js" defer></script>

<section class="bq-anneau" data-bq-anneau data-bq-anneau-curseur aria-label="Les planches de l'atelier">
  <div class="bq-anneau__scene">
    <figure class="bq-anneau__corps" data-bq-anneau-nom="Longboard neuf pieds">
      <img src="longboard-640.png" srcset="longboard-640.png 640w, longboard-1280.png 1280w"
           sizes="(min-width: 750px) 30vw, 60vw" width="720" height="1280"
           alt="Longboard crème, debout" decoding="async">
    </figure>
    <!-- une figure par visuel -->
  </div>
</section>
```

Le script clone les visuels pour remplir l'anneau, et ajoute le visuel de devant (net, cliquable),
le reflet, les commandes (lecture, repères 01..n, flèches) et l'annonce pour lecteurs d'écran.
Le nom vient de `data-bq-anneau-nom`, sinon du `figcaption`, sinon du `alt`. `<picture>` marche.

API : `BQ.anneau.init(racine, options)` renvoie
`{ destroy, suivant(), precedent(), aller(i), lecture(), pause(), progres(p), rafraichir(), index() }`.
Appeler `init` deux fois sur le même élément rend la même instance.

Évènements émis sur la racine (ils remontent) :

- `bq:anneau:change`, `detail: { index, nom, total }`, à chaque changement de visuel.
- `bq:anneau:voir`, `detail: { index, nom, image }`, annulable, au clic sur le visuel de devant.

Évènements écoutés : `bq:photos` sur `document` et `load` des images (clones, héros et pieds remis
à jour), `bq:flip:ouvre` / `bq:flip:ferme` (la lecture s'arrête pendant l'agrandi).

Composer :

- Avec `motion/agrandir-flip` chargé, le clic sur le visuel de devant l'agrandit. Les attributs
  `data-bq-flip-pins`, `data-bq-flip-src`, `data-bq-flip-titre` posés sur la figure sont transmis.
- Avec un panneau à côté : `data-bq-anneau-pause-sur="#panneau"` met la lecture en pause au survol
  du panneau et l'arrête au premier clic dedans. Changer le contenu du panneau se fait en écoutant
  `bq:anneau:change`.
- Piloté de l'extérieur : `data-bq-pilote="externe"` coupe la lecture auto, puis `progres(p)` (0 à 1)
  place l'anneau du premier au dernier visuel. La racine porte `el.bqPilote = { progres }`.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-anneau-mode` | `auto` | `anneau`, `ligne` ou `auto` |
| `data-bq-anneau-bascule` | `750` | largeur de scène (px) sous laquelle `auto` passe en ligne |
| `data-bq-anneau-auto` | `5000` | ms par visuel ; `non` coupe la lecture auto |
| `data-bq-anneau-reperes` | `oui` | `non` retire les repères 01..n (reste la ligne de progression) |
| `data-bq-anneau-reflet` | `oui` | `non` retire le reflet de lumière à chaque changement |
| `data-bq-anneau-curseur` | absent | curseur « Glisser / Voir », souris fine uniquement |
| `data-bq-anneau-curseur-glisser` / `-voir` | `Glisser` / `Voir` | textes du curseur |
| `data-bq-anneau-voir` | `dans` | `dans` (calque sur la pièce), `plein` (plein écran) ou `non` |
| `data-bq-anneau-pieds` | `oui` | `non` coupe le repérage des pieds |
| `data-bq-anneau-corps` | `8` | nombre minimal de corps sur l'anneau (12 pour 6 visuels) |
| `data-bq-anneau-raideur` | `95` | K du ressort, amortissement critique |
| `data-bq-anneau-grossi` | `1.08` | grossissement du visuel de devant |
| `data-bq-anneau-rayon` | `0.62` | rayon de l'anneau, en largeurs de scène |
| `data-bq-anneau-perspective` | `1.65` | distance de la caméra, en largeurs de scène |
| `data-bq-anneau-horizon` | `0.36` | ligne de fuite, en hauteurs de scène |
| `data-bq-anneau-sol` | `34` | marge sous les pieds (px) |
| `data-bq-anneau-flou` | `1` | multiplicateur du flou de profondeur, `0` pour l'enlever |
| `data-bq-anneau-entree` | `1.15` | rotation d'entrée, en pas |
| `data-bq-anneau-pause-sur` | aucun | sélecteur d'une zone qui met en pause puis arrête la lecture |
| `data-bq-point` (figure ou image) | `50% 50%` | point d'intérêt en variante cadres |
| `--bq-anneau-hauteur` | `clamp(380px, 76vh, 860px)` | hauteur de la scène |
| `--bq-anneau-ratio` | `0.5625` | largeur / hauteur de chaque visuel |
| `--bq-anneau-ombre-largeur` | `150%` | largeur de l'ombre de contact (réduire pour un objet étroit) |
| `--bq-anneau-ombre` | `rgb(31 27 22 / 0.3)` | couleur de l'ombre |
| `--bq-anneau-rayon` | `--r-m` | arrondi des cadres |
| `--bq-anneau-repere-large` | `190px` | largeur du repère courant |
| `--bq-anneau-accent` | `--c-texte` | couleur du remplissage des repères |
| `options.ligne` (JS) | `{ ax: .3, ay: 22, sx: .32, sy: 22, sr: .76, ex: .55 }` | géométrie de la ligne diagonale |

## Variantes

- `bq-anneau bq-anneau--cadres` : photos ordinaires, recadrées (`object-fit: cover`) dans un cadre
  arrondi. Régler `--bq-anneau-ratio` (0.62 à 0.75) pour laisser de l'air entre les cadres.
- `data-bq-anneau-mode="ligne"` : ligne diagonale à toute largeur, pour une colonne étroite.
- `data-bq-anneau-auto="non"` : aucun mouvement sans geste de l'utilisateur.
- Plein cadre sous un en-tête : `--bq-anneau-hauteur: calc(100svh - 72px)`.

## Accessibilité et mouvement réduit

La racine est une région « carrousel », la scène se focalise et répond aux flèches gauche et
droite. Le visuel de devant porte le texte alternatif, les corps de l'anneau sont masqués aux
lecteurs d'écran (doublons décoratifs). Chaque changement est annoncé poliment quand la lecture
auto est arrêtée ; pendant la lecture auto l'annonce est coupée (sinon elle parlerait toutes les
5 secondes), et un bouton pause est toujours présent. La lecture attend tant que le focus clavier
est dans la pièce. Cibles de 44 px. Sans JS : rangée horizontale à aimantation.

Avec `prefers-reduced-motion: reduce` : pas de lecture auto, pas de ressorts (le visuel saute à sa
place), pas de reflet, pas d'entrée, curseur sans inertie.

## Performance

Le script n'écrit que `transform`, `opacity`, `filter` et `z-index`, et seulement quand la valeur
change. La boucle `requestAnimationFrame` ne tourne que si la pièce est à l'écran, l'onglet actif,
et qu'il reste un mouvement ou une lecture en cours : au repos sans lecture, zéro image calculée.
Le flou porte sur 12 images : sur un appareil faible, `data-bq-anneau-flou="0"`. Deux exceptions à
la règle « transform et opacity seulement », reprises de la mécanique d'origine et limitées aux
repères : `flex-basis` du repère courant et `letter-spacing` de son nom.

Poids des images : chaque visuel est affiché au plus à la hauteur de la scène. Fournir un
`srcset` et des détourés en WebP ou AVIF avec transparence.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Anneau({ children, onChange }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const inst = window.BQ.anneau.init(el);
    const change = (e) => onChange && onChange(e.detail);
    el.addEventListener("bq:anneau:change", change);
    return () => { el.removeEventListener("bq:anneau:change", change); inst.destroy(); };
  }, []);
  return (
    <section ref={ref} className="bq-anneau" data-bq-anneau aria-label="Nos planches">
      <div className="bq-anneau__scene">{children}</div>
    </section>
  );
}
```

Charger `carrousel-anneau.js` une fois (`<Script src strategy="afterInteractive">`). Le script
ajoute des éléments dans la racine : ne pas laisser React re-rendre le contenu de la scène sans
appeler `destroy()` puis `init()`.
