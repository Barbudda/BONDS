# Cadre à repères

## Ce que ça fait

Annote une photo comme un viseur sobre : un cadre dont seuls les quatre coins sont visibles
(découpe `clip-path`), un viseur en croix, des coordonnées et des étiquettes en mono sur une
petite plaque lisible. CSS seul, clair sur photo sombre, sombre sur photo claire.

## Quand s'en servir / quand l'éviter

- Oui : désigner un spot sur une photo de côte, une zone traitée sur une carrosserie, un lot de
  thé ; habiller une photo de hero ou une scène épinglée d'un HUD discret.
- Non : partout sur un site (le motif lasse vite) ; à la place d'une légende quand l'information
  compte (les repères sont un habillage, le texte doit exister ailleurs).

## Intégration

```html
<link rel="stylesheet" href="cadre-reperes.css">

<figure class="bq-reperes" style="--bq-reperes-ratio: 21 / 9; --bq-reperes-point: 70% 56%">
  <img src="spot-1280.jpg" srcset="spot-640.jpg 640w, spot-1280.jpg 1280w, spot-1920.jpg 1920w"
       sizes="100vw" width="1800" height="1200" alt="Le spot vu depuis la dune" loading="lazy" decoding="async">
  <span class="bq-reperes__cadre" aria-hidden="true"></span>
  <span class="bq-reperes__groupe" style="--bq-reperes-x: 70%; --bq-reperes-y: 56%">
    <span class="bq-reperes__viseur" aria-hidden="true"></span>
    <span class="bq-reperes__etiquette bq-reperes__etiquette--gauche">Le pic</span>
  </span>
  <p class="bq-reperes__coord"><span>43,6612° N</span><span>1,4423° O</span></p>
  <figcaption class="bq-reperes__credit">Photo : Prénom Nom</figcaption>
</figure>
```

Astuce de cadrage : si le viseur est posé au même endroit que le point de cadrage
(`--bq-reperes-point: 70% 56%` et viseur à `70% 56%`), il reste exactement sur son détail quel que
soit le ratio du cadre (bureau, mobile). Pour plusieurs détails à suivre au recadrage, utiliser
`composants/points-chauds`, qui calcule la position réelle.

La classe s'ajoute aussi à un cadre existant : `<figure class="bq-photo bq-reperes">`. Si
`BQ.photo` a mesuré une photo claire (`data-bq-ton="clair"`), la variante sombre s'applique seule.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-reperes-ratio` | `3 / 2` | ratio réservé de la photo |
| `--bq-reperes-point` | `50% 50%` | point de cadrage (object-position) |
| `--bq-reperes-retrait` | `16px` (10px sous 520px) | distance du cadre aux bords |
| `--bq-reperes-coin` | `22px` (16px sous 520px) | longueur des coins visibles |
| `--bq-reperes-epaisseur` | `1.5px` | épaisseur des traits |
| `--bq-reperes-x` / `--bq-reperes-y` | `50%` | position du viseur (et d'une zone) |
| `--bq-reperes-viseur` | `30px` | taille du viseur |
| `--bq-reperes-l` / `--bq-reperes-h` | `30%` | taille d'une zone (`bq-reperes__cadre--zone`) |
| `--bq-reperes-voile` | `0.7` (clair) / `0.78` (sombre) | opacité de la plaque sous le texte |
| `--bq-reperes-rayon` | `0` | arrondi |
| `--bq-reperes-z` | `2` | empilement des repères |
| `--bq-photo-teinte` | `--c-surface-2` | teinte d'attente et d'échec |

## Variantes

- `bq-reperes--clair` (défaut) : traits clairs, plaque sombre, pour une photo sombre.
- `bq-reperes--sombre` : traits foncés, plaque claire, pour une photo claire.
- `bq-reperes__cadre--zone` : un second cadre à coins autour d'une zone précise.
- `bq-reperes__coord--haut-gauche`, `--haut-droite`, `--bas-droite` : place du bloc de coordonnées.
- `bq-reperes__etiquette--gauche` : étiquette à gauche du viseur.

## Accessibilité et mouvement réduit

Cadres et viseurs sont `aria-hidden`. Le texte est sur une plaque calculée pour tenir 4,5:1 au
pire cas (plaque sombre à 70 % sur photo blanche : 6,2:1 ; plaque claire à 78 % sur photo noire :
9:1). Aucune animation : rien à couper en mouvement réduit. Une image en échec est recouverte par
la teinte (pseudo-élément qui n'existe que sur une image non chargée) : ni icône cassée, ni texte
alternatif qui déborde.

## Performance

CSS seul, quelques éléments positionnés, aucun script, aucune image en plus.

## Avec React / Next.js

Rien à initialiser : importer `cadre-reperes.css` et écrire le balisage. Avec `next/image` en
`fill`, poser le ratio sur la figure (`style={{ aspectRatio: "21 / 9" }}`) et garder les repères
après l'image.

```jsx
export function PhotoReperee({ src, alt }) {
  return (
    <figure className="bq-reperes" style={{ "--bq-reperes-ratio": "21 / 9" }}>
      <img src={src} alt={alt} width={1800} height={1200} loading="lazy" decoding="async" />
      <span className="bq-reperes__cadre" aria-hidden="true" />
    </figure>
  );
}
```
