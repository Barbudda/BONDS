# Étapes d'un processus

## Ce que ça fait

Déroule les étapes d'un processus en frise : pastilles numérotées reliées par un trait, à la
verticale en mobile, à l'horizontale au-dessus de 860 px. Numéros et trait viennent du CSS, le
balisage est une simple liste ordonnée. CSS seul.

## Quand s'en servir / quand l'éviter

- Oui : trois à six étapes qui se suivent vraiment dans le temps (commande sur mesure, prise en
  charge d'un véhicule, déroulé d'une location).
- Non : pour des arguments sans ordre (ce n'est pas une frise), ou au-delà de six étapes à
  l'horizontale : passer en `bq-etapes--verticale`.

## Intégration

```html
<link rel="stylesheet" href="processus-etapes.css">

<ol class="bq-etapes">
  <li class="bq-etapes__etape">
    <h3 class="bq-etapes__titre">Le relevé</h3>
    <p class="bq-etapes__texte">Ce qui se passe, en une phrase.</p>
    <p class="bq-etapes__duree">Une heure à l'atelier</p>
  </li>
  <li class="bq-etapes__etape bq-etapes__etape--active">…</li>
  <!-- un <li> par étape -->
</ol>
```

`__duree` est facultatif. Adapter le niveau de titre (`h3`) à la page.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-etapes-pastille` | `2.5rem` | diamètre de la pastille |
| `--bq-etapes-ecart` | `var(--e-6)` = 40 px | écart entre deux étapes (et longueur du trait) |
| `--bq-etapes-trait` | `var(--c-texte)` | couleur du trait et du contour des pastilles |
| `--bq-etapes-style` | `solid` | style du trait (`dashed`, `dotted`) |

## Variantes

- `bq-etapes--verticale` : frise verticale à toutes les largeurs.
- `bq-etapes--pointilles` : trait en tirets, pour des étapes dont le délai varie.
- `bq-etapes__etape--active` sur un `<li>` : pastille pleine en accent, pour l'étape en cours
  d'un suivi ou celle que l'on veut souligner. Ajouter `aria-current="step"` si elle indique une
  position réelle.

## Accessibilité et mouvement réduit

Liste ordonnée : le nombre d'étapes et la position sont annoncés nativement. Les numéros des
pastilles sont décoratifs (compteur CSS) et doublent cette numérotation. L'étape active ne repose
pas que sur la couleur : sa pastille est pleine, les autres sont vides. Aucune animation.

## Performance

Aucun JS, aucune image, aucune animation.

## Avec React / Next.js

Pas de script : copier le balisage en JSX et importer le CSS. Pour faire entrer les étapes en décalé,
poser `data-bq-reveal` (pièce `motion/reveal-au-scroll`) sur la liste.
