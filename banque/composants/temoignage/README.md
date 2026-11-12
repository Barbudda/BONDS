# Témoignage

## Ce que ça fait

Met en page un seul témoignage, en grand : guillemet ouvrant en marge, citation en serif sur neuf
colonnes, signature décalée à droite derrière un filet, portrait facultatif à côté du nom.

**Ne jamais publier un témoignage inventé.** La démo affiche un texte d'exemple signé « Prénom,
métier » : c'est un gabarit, pas un contenu. En production, la citation est recopiée mot pour mot,
signée du vrai nom (ou du prénom et du métier si la personne le préfère), avec son accord écrit.
Sans témoignage réel, on retire la section.

## Quand s'en servir / quand l'éviter

- Oui : quand un client a dit une phrase précise, qui parle d'un résultat ou d'un détail du
  travail, et qu'il accepte qu'on la publie.
- Non : pour aligner trois avis en cartes avec des étoiles, pour un avis vague (« Super
  prestation ! »), ou tant qu'aucun client n'a donné son accord.

## Intégration

```html
<link rel="stylesheet" href="temoignage.css">
<script src="temoignage.js" defer></script> <!-- seulement s'il y a un portrait -->

<figure class="bq-temoignage">
  <blockquote class="bq-temoignage__citation">
    <p>La citation, recopiée mot pour mot. Un passage peut être en <em>italique</em>.</p>
  </blockquote>
  <figcaption class="bq-temoignage__signature">
    <!-- portrait facultatif -->
    <span class="bq-temoignage__portrait">
      <img src="portrait-160.jpg" srcset="portrait-160.jpg 1x, portrait-320.jpg 2x"
           width="320" height="400" alt="" data-bq-point="50% 30%" loading="lazy" decoding="async">
    </span>
    <span class="bq-temoignage__nom">Prénom, métier</span>
    <span class="bq-temoignage__contexte">Ce qui a été commandé, et quand</span>
  </figcaption>
</figure>
```

Ne pas saisir de guillemets dans le texte : le guillemet ouvrant est dessiné par le CSS. Si la
citation vient d'une page publique (avis en ligne, article), ajouter l'attribut `cite` au
`blockquote` et un lien vers la source dans `__contexte`.

### Avec vos photos

- **Le portrait est facultatif**, et demande un accord de plus : la personne accepte que sa photo
  soit publiée à côté de sa phrase. Sans cet accord, pas de portrait ; la citation se suffit.
  Jamais de visage de banque d'images ni de portrait généré.
- **Format.** Petit cadre de 72 px en `4 / 5` (`--bq-temoignage-portrait`,
  `--bq-temoignage-ratio`). Une photo horizontale est recadrée : viser le visage avec
  `data-bq-point="50% 30%"`. Portrait rond : `--bq-temoignage-ratio: 1` et
  `--bq-temoignage-portrait-rayon: 50%`.
- **`alt=""`** : le nom est écrit juste à côté, le répéter n'apporte rien à un lecteur d'écran.
- **Photo claire ou sombre.** Aucun texte sur la photo. Sur la variante teintée, une photo très
  claire se détache moins : garder le cadre carré plutôt que rond.
- **Crédit.** S'il en faut un, l'écrire dans `__contexte` (« Portrait : Prénom Nom »).
- Le script est facultatif : sans lui la photo s'affiche, cadrée au centre, dans son format réservé. Avec lui, `data-bq-point` est lu, la photo entre en fondu une fois chargée, et un fichier manquant laisse la teinte d'attente au lieu d'une icône cassée.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-temoignage-taille` | `var(--t-3xl)` | corps de la citation |
| `--bq-temoignage-largeur` | `24ch` | longueur de ligne de la citation |
| `--bq-temoignage-guillemet` | `var(--c-accent)` | couleur du guillemet |
| `--bq-temoignage-fond` | transparent | fond de la section |
| `--bq-temoignage-espace` | `var(--e-8)` = 104 px | marge intérieure haute et basse |
| `--bq-temoignage-portrait` | `4.5rem` | largeur du portrait |
| `--bq-temoignage-ratio` | `4 / 5` | format réservé du portrait |
| `--bq-temoignage-portrait-rayon` | `var(--r-s)` | arrondi du portrait (`50%` pour un rond) |
| `data-bq-point` (sur l'image) ou `--bq-temoignage-point` | `50% 50%` | point d'intérêt du portrait |
| `--bq-temoignage-teinte` | `var(--c-surface-2)` | couleur du cadre avant l'arrivée du portrait, et s'il manque |

Longueur conseillée : 120 à 220 signes. Au-delà, réduire le corps à `var(--t-2xl)`.

## Variantes

- `bq-temoignage--court` : pour une seule phrase de moins de 60 signes, composée au corps du hero.
- `bq-temoignage--teinte` : fond `--c-accent-doux`, guillemet et contexte en couleur de texte.

## Accessibilité et mouvement réduit

Structure `figure` > `blockquote` + `figcaption` : la citation et son auteur sont liés pour les
lecteurs d'écran. Le guillemet géant est un pseudo-élément décoratif ; en accent il reste
au-dessus de 3:1 (grand corps). Seule animation : le fondu d'arrivée du portrait, coupé avec
`prefers-reduced-motion: reduce`.

## Performance

Sans portrait : aucun JS, aucune image. Avec : une image de 160 pixels de large (320 en 2x),
`loading="lazy"`, et un script facultatif de 2,4 ko.

## Avec React / Next.js

```jsx
"use client";
import { useEffect, useRef } from "react";

export function Temoignage({ children }) {
  const ref = useRef(null);
  useEffect(() => {
    const p = window.BQ.temoignage.init(ref.current);
    return () => p.destroy();
  }, []);
  return <figure ref={ref} className="bq-temoignage">{children}</figure>;
}
```

Le script ne sert qu'aux photos (point d'intérêt, fondu, échec) ; sans photo, copier le balisage en
JSX et importer le CSS suffit. Avec `next/image`, garder le cadre et passer `fill` et `sizes` à
l'image : le cadre réserve le format.
