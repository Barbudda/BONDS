# Champ ASCII

## Ce que ça fait

Remplit le fond d'une grille de caractères. Avec une vraie photo dans le conteneur, leur densité
suit la luminance de la photo, qui se lit alors en signes ; sans photo, elle suit un bruit lent
qui dérive. Autour de la souris, les caractères s'épaississent et prennent la couleur d'accent.

## Quand s'en servir / quand l'éviter

- Oui : portfolio de développeur, studio technique, page d'un outil, pied de page ; photo
  d'ambiance qu'on veut évoquer plutôt que montrer ; thème qui a déjà une police mono de caractère.
- Non : photo de produit à montrer en détail, site d'artisan ou de restaurant où le registre
  « machine » n'a rien à faire, texte long posé directement sur le champ, habillage en fausse
  fenêtre de terminal.

## Intégration

```html
<link rel="stylesheet" href="ascii.css">
<script src="ascii.js" defer></script>

<!-- Photo en caractères, en fond de section -->
<section style="position: relative; isolation: isolate;">
  <div data-bq-ascii>
    <img src="cote-1280.jpg"
         srcset="cote-640.jpg 640w, cote-1280.jpg 1280w, cote-1920.jpg 1920w"
         sizes="100vw" width="1920" height="1280"
         alt="La côte vue depuis la dune"
         data-bq-point="50% 55%" decoding="async">
  </div>
  <div class="aplat"><h1>…</h1></div>
</section>

<!-- Dans le flux, au ratio réservé -->
<div data-bq-ascii class="bq-ascii--cadre" style="--bq-ascii-ratio: 4 / 5" data-bq-ascii-couleur="photo">
  <img src="portrait.jpg" width="1200" height="1500" alt="…" loading="lazy" decoding="async">
</div>

<!-- Sans photo : champ de bruit sous le texte -->
<div data-bq-ascii></div>
```

Dès que le conteneur contient une `<img>` (seule ou dans un `<picture>`), le mode photo
s'active. L'image reste dans le DOM, rendue transparente : son `alt` est lu, et elle réapparaît
telle quelle si les caractères ne peuvent pas être dessinés. `data-bq-ascii-image="photo.jpg"`
fait la même chose sans balise (image décorative).

En fond, le conteneur se place en `position: absolute; inset: 0; z-index: -1` : le parent doit
porter `position: relative` et `isolation: isolate`. Le curseur est suivi à l'échelle de la
fenêtre : le fond réagit même quand la souris survole le contenu posé dessus.

### Photos d'une autre origine et `file://`

Le mode photo lit les pixels. Le navigateur l'interdit pour une image d'une autre origine sans
en-têtes CORS, et pour toute image en `file://` (double-clic sur la démo). La pièce renonce alors
sans erreur et laisse la photo d'origine, cadrée pareil. Pour un CDN qui envoie
`Access-Control-Allow-Origin`, ajouter `crossorigin="anonymous"` sur l'`<img>`. Les photos servies
par le site lui-même et celles du bouton « Mes photos » marchent toujours.

## Réglages

Chaque réglage existe en attribut `data-bq-ascii-<nom>` (relu à chaud) et en option de
`BQ.ascii.init(el, { nom: valeur })`. L'attribut l'emporte. Quand deux défauts sont donnés, le
premier vaut sans photo, le second avec.

| Réglage | Défaut | Effet |
|---|---|---|
| `taille` | `14` / `10` | corps des caractères en pixels |
| `contraste` | `1.6` / `1.2` | sans photo : part de vide entre les plages ; avec : contraste de la photo |
| `opacite` | `0.45` / `1` | opacité de tout le champ |
| `curseur` | `180` / `110` | rayon d'influence de la souris en pixels, `0` pour la couper |
| `graisse` | `400` / `700` | graisse des caractères : une photo demande du gras pour tenir ses noirs |
| `interligne` | `1.3` / `1.1` | hauteur d'une ligne, en multiple du corps |
| `rampe` | `" .:-=+*#%"` / `" .:-=+*#%@"` | caractères du plus vide au plus plein |
| `couleur` | `theme` | photo seulement : `photo` teinte chaque caractère par la photo |
| `ondulation` | `0.12` | photo seulement : frémissement discret de la densité, `0` pour une image fixe |
| `niveaux` | `1` | photo seulement : niveaux automatiques, `0` pour les couper |
| `inverse` | absent | photo seulement : présent, négatif |
| `data-bq-point` (sur l'image ou le conteneur) | `50% 50%` | point d'intérêt gardé au recadrage |
| `motif` | `260` | taille des plages de bruit (et de l'ondulation) en pixels CSS |
| `vitesse` | `1` | vitesse de la dérive, `0` pour figer |
| `cadence` | `12` | images par seconde : bas, effet saccadé assumé |
| `police` ou `--bq-ascii-police` | `var(--f-mono)` | police de la grille |
| `graine` | `11` | change le motif de bruit |
| `dpr` | `2` | plafond de densité de pixels (le texte demande de la netteté) |
| `instant` | `30` | moment affiché quand le mouvement est réduit |
| `trait` ou `--bq-ascii-trait` | `var(--c-texte-doux)` / `var(--c-texte)` | couleur des caractères |
| `accent` ou `--bq-ascii-accent` | `var(--c-accent)` | couleur autour du curseur |
| `--bq-ascii-fond` | `transparent` | couleur de fond du conteneur |
| `--bq-ascii-ratio` (variante cadre) | `3 / 2` | ratio réservé |

Le sens se règle seul : encre sombre sur fond clair, les ombres de la photo portent les
caractères pleins ; encre claire sur fond sombre, ce sont les lumières. La pièce compare `trait`
à `--bq-ascii-fond` (ou `--c-fond`) : si le champ est posé sur une autre couleur que celle du
thème, la donner dans `--bq-ascii-fond`.

### Réglages conseillés selon la photo

| Photo | Réglages |
|---|---|
| Claire (ciel, plage) sur thème clair | `contraste="1.5"` : sinon peu de caractères, la photo s'efface |
| Sombre sur thème clair | rien à changer : les ombres font le dessin |
| Sombre sur thème sombre | `contraste="1.4"`, `couleur="photo"` pour retrouver les lumières colorées |
| Portrait | `taille="8"` ou `9`, `ondulation="0"` : le visage ne doit pas frémir |

## Variantes

- `bq-ascii--cadre` : visuel dans le flux, ratio réglé par `--bq-ascii-ratio`.
- Couleur : `data-bq-ascii-couleur="photo"`. La teinte vient de la photo, foncée sur fond clair
  et éclaircie sur fond sombre pour rester lisible.
- Blocs : `data-bq-ascii-rampe=" ░▒▓█"`, `taille="12"`, `ondulation="0"`.
- Binaire, sans photo : `data-bq-ascii-rampe=" 01"`, `contraste="2.4"`.
- Sans curseur : `data-bq-ascii-curseur="0"`.

## Accessibilité et mouvement réduit

Les caractères sont dessinés dans un canvas `aria-hidden` : aucun lecteur d'écran ne les lit.
C'est l'`<img>` d'origine, conservée, qui porte le texte alternatif. Avec `prefers-reduced-motion:
reduce`, une seule image est dessinée : la photo en caractères est fixe, sans ondulation, et le
curseur n'a plus d'effet. Au tactile, le fond ne réagit pas au doigt. Sans JS, la photo s'affiche
normalement (ou la couleur de fond seule s'il n'y a pas de photo). Une photo introuvable se
retire et laisse le champ de bruit.

Aucun texte ne tient posé sur une photo en caractères : poser titres et paragraphes sur un aplat
(`background: var(--c-fond)` avec une marge intérieure), comme dans la démo. Sans photo, tenir
l'opacité sous 0.5 quand du texte passe par-dessus.

## Performance

La photo est lue une seule fois par chargement et par redimensionnement, à raison d'un pixel par
case. La grille est ensuite recalculée 12 fois par seconde, et seules les cases dont le caractère
change sont redessinées. Boucle suspendue hors écran et onglet caché. Un corps de 6 px sur un
écran 4K multiplie les cases : rester à 8 px ou plus pour un fond plein écran. La grille est
remesurée quand la police du thème finit de charger.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function PhotoAscii({ src, alt, point = "50% 50%", ...props }) {
  const ref = useRef(null);
  useEffect(() => {
    const a = window.BQ.ascii.init(ref.current);
    return () => a.destroy();
  }, [src]);
  return (
    <div ref={ref} data-bq-ascii {...props}>
      <img src={src} alt={alt} data-bq-point={point} decoding="async" />
    </div>
  );
}
```

Charger `ascii.js` une fois (`<Script src strategy="afterInteractive">` ou copie dans
`public/`), ou transformer l'IIFE en module en exportant `init`.
