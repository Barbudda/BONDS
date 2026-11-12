# Gabarit : portfolio de créateur

## Ce que ça fait

Le portfolio d'Hugo, développeur web qui fait des sites pour artisans : un titre géant avec un
visuel détouré aimanté, deux rangées de captures qui glissent en sens inverse, puis quatre panneaux
qui se recouvrent en alternant clair et sombre (à propos, services, projets, contact). Huit pièces
de la banque chargées depuis leur dossier, un `gabarit.css` de mise en page, aucun script de colle.

## Intégration

Ouvrir `demo.html`. Pour en faire un site :

1. Copier les pièces avec `npm run banque-composer -- --pieces gabarits/portfolio-createur --vers <dossier>`.
2. Charger un thème de `tokens/` à la place de `socle/demo.css`, retirer `socle/demo.js` et la règle
   `html:not(.demo-integre) .bq-hero-geant` de `gabarit.css` (elle ne sert qu'à la barre des démos).
3. Remplacer le détouré par un PNG ou WebP transparent, les captures par de vrais projets, les
   trois projets (fictifs, marqués comme tels) par de vrais chantiers.
4. Brancher le formulaire : retirer `data-bq-formulaire-simule` et donner un `action`.

L'ordre de la page :

```html
<section class="bq-hero-geant" data-bq-hero-geant>…</section>
<section class="bq-rangees vitrine" data-bq-rangees>…</section>
<div class="bq-superposees bq-superposees--alterne">
  <section class="bq-superposees__panneau" id="a-propos">…lecture-progressive, boutons…</section>
  <section class="bq-superposees__panneau" id="services">…liste-prestations…</section>
  <section class="bq-superposees__panneau" id="projets">…cartes-empilees…</section>
  <section class="bq-superposees__panneau" id="contact">…formulaire-contact…</section>
</div>
```

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--bq-hero-geant-hauteur` | `100svh` (moins la barre dans la banque) | hauteur du hero |
| `padding-block` de `.vitrine` | `--e-7` en haut, `--e-8` + 48px en bas | air autour des rangées ; le bas laisse la place du premier panneau qui remonte |
| `--bq-prestations-num` (sur `.services`) | `clamp(3rem, 9vw, 7rem)` | largeur de la colonne des numéros |
| `--bq-empile-haut`, `--bq-empile-cran` (sur `.projets`) | `84px`, `22px` | où la pile se colle, tranche visible de chaque carte |
| `data-bq-empile-reduction` | `0.03` | réduction d'une carte recouverte |
| fonds de `.projet`, `:nth-child(2)`, `:nth-child(3)` | surface, surface-2, accent doux | teinte de chaque carte (opaque, obligatoire) |
| `data-bq-lecture` | `mot` | `caractere` (valeur vide) pour allumer lettre par lettre |
| `data-bq-formulaire-simule` | `succes` | à retirer en production |

Thèmes : tout lit le contrat de variables. Les panneaux sombres inversent `--c-fond`, `--c-texte` et
les surfaces : liste, cartes, boutons et formulaire suivent sans réglage (vérifié avec
`?theme=maree` et `?theme=nuit-cuivre`). Sous 820px, cartes et contact passent en une colonne.

Mouvement réduit : le texte « à propos » est allumé d'emblée, les rangées ne glissent pas, les
cartes s'empilent sans réduction, l'aimant du détouré est coupé. Tout le contenu reste visible.

## Bout par bout

- **`composants/hero-titre-geant`** : le titre est ajusté à la largeur, le visuel détouré passe
  devant et suit le pointeur quand il s'approche. Phrase et bouton sont ceux de la pièce. Seule :
  son balisage ; sans détouré, retirer la `<figure>`.
- **`motion/rangees-scroll`** : dix captures en deux rangées, la seconde en `data-bq-rangees-sens="gauche"`.
  Le script duplique les pistes. Seule : une section `data-bq-rangees` avec une ou plusieurs rangées.
- **`composants/sections-superposees`** : le conteneur `bq-superposees--alterne` fait remonter chaque
  panneau sur le précédent et passe un panneau sur deux en sombre. CSS seul. Seule : le conteneur
  et ses panneaux, avec ce qu'on veut dedans.
- **`motion/lecture-progressive`** : le paragraphe « à propos » s'allume mot par mot entre 80 % et
  20 % de la hauteur d'écran. Seule : `data-bq-lecture` sur un paragraphe.
- **`composants/boutons`** : le groupe sous « à propos » (primaire et lien) et le bouton contour de
  chaque projet. Seule : les classes `bq-bouton` sur un `<a>` ou un `<button>`.
- **`composants/liste-prestations`** : cinq services numérotés par un compteur CSS, sans photo, avec
  une seule colonne de droite (« Sur devis »). Dans le panneau sombre elle suit les couleurs
  inversées. Seule : `<ol class="bq-prestations">`.
- **`motion/cartes-empilees`** : trois projets qui se collent sous l'en-tête et se recouvrent. La
  mise en page de la carte (`.projet` : numéro, genre, nom, texte, bouton, photo) est dans
  `gabarit.css`, la photo et sa légende sont celles de la pièce. Seule : `<ol class="bq-empile" data-bq-empile>`.
- **`composants/formulaire-contact`** : validation, envoi simulé, écran de succès. Seule : son
  balisage, avec `action` ou une fonction `envoyer`.

### Colles écrites

- `gabarit.css` uniquement : surtitres et titres communs, centrage du bloc « à propos », gabarit des
  cartes projet, grille du contact, version une colonne.
- Aucun `gabarit.js` : aucune pièce n'a besoin d'en piloter une autre ici.

### Contournements

- Aucune modification de pièce. Les cartes collantes de `cartes-empilees` fonctionnent dans un
  panneau de `sections-superposees` parce que celui-ci ne pose pas d'`overflow`.
- `hero-titre-geant` vise `100svh` : dans la banque, la barre des démos pousse le bas du hero hors
  de l'écran, d'où la règle `html:not(.demo-integre)` qui retire sa hauteur.
- Avec une photo non détourée (« Mes photos »), le visuel du hero est un rectangle qui couvre une
  partie du titre : la pièce attend un fichier transparent.
