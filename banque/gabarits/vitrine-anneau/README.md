# Gabarit : vitrine en anneau

## Ce que ça fait

La boutique d'un atelier de surf fictif sur un seul écran : six planches tournent sur un anneau, un
clic sur celle de devant l'agrandit avec trois pins, et le panneau de droite liste le montage
(planche, dérive, housse) à ajouter à une sélection locale dont le compteur vit dans l'en-tête.
Six pièces de la banque chargées depuis leur dossier ; `gabarit.js` relie l'anneau au panneau.
Les prix sont des exemples, marqués comme tels dans la page, et rien n'est vendu.

## Intégration

Ouvrir `demo.html`. Pour en faire un site :

1. Copier les pièces avec `npm run banque-composer -- --pieces gabarits/vitrine-anneau --vers <dossier>`.
2. Charger un thème de `tokens/` à la place de `socle/demo.css`, retirer `socle/demo.js` et la
   fonction `calerEntete` de `gabarit.js`.
3. Remplacer les six figures par vos visuels détourés (ou ajouter `bq-anneau--cadres` pour des
   photos ordinaires) et écrire sur chacune ses données :

```html
<figure class="bq-anneau__corps" data-bq-anneau-nom="Fish deux dérives" data-bq-flip-surtitre="Planche 02"
        data-vitrine-id="planche-fish" data-vitrine-prix="640" data-vitrine-tailles='["5 pieds 4","5 pieds 6"]'
        data-bq-flip-pins='[{"x":50,"y":10,"titre":"Planche","texte":"…","id":"planche"}, …]'>
  <img src="fish.png" width="720" height="1280" alt="Fish vert, debout">
</figure>
```

4. Dans le panneau, la ligne marquée `data-vitrine-ligne` est celle que la colle réécrit à chaque
   changement de planche. Les autres lignes (`data-bq-look-pin="derive"`, `"housse"`) sont fixes.
5. Pour un vrai panier, retirer `selection-locale` et écouter `bq:panier:ajout` (voir son README).

L'ordre de la page : `entete-navigation` (avec le bouton « Sélection »), `<main class="vitrine">`
qui contient la scène (`.vitrine__scene` : titre et `bq-anneau`) et le panneau (`bq-look`), puis la
racine `data-bq-selection` en fin de page.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-vitrine-id`, `-prix`, `-tailles` (sur chaque figure) | dans le HTML | ce que la ligne « planche » du panneau affiche pour ce visuel |
| `data-vitrine-ligne` (sur une ligne du panneau) | première ligne | ligne réécrite par la colle |
| `--bq-anneau-hauteur` (sur `.vitrine .bq-anneau`) | fenêtre moins en-tête, titre et commandes | hauteur de la scène (70svh sous 750px) |
| `--bq-anneau-ombre-largeur` | `110%` | ombre de contact, resserrée pour une planche |
| colonne du panneau (`grid-template-columns` de `.vitrine`) | `380px` dès 1100px | largeur du panneau amarré |
| `data-bq-anneau-pause-sur` | `#look` | la lecture auto s'arrête quand on s'occupe du panneau |
| `data-bq-look-remise` | `10` | % retiré du prix du montage complet ; `0` pour l'enlever |
| `data-bq-selection-cle` | `bq-gabarit-vitrine-anneau` | clé de stockage, une par boutique |
| `data-bq-reflet-evenement` (sur le bouton « Sélection ») | `bq:panier:ajout` | ce qui déclenche le reflet |

Thèmes : tout lit le contrat de variables (`?theme=maree`, `?theme=nuit-cuivre`). Sous 1100px le
panneau passe sous la scène ; sous 750px l'anneau devient une ligne diagonale, les lignes du
panneau défilent à l'horizontale (`bq-look--rail`) et le choix d'option devient une feuille du bas.

Mouvement réduit : pas de lecture auto ni de ressort, pas de reflet, l'agrandi s'ouvre sans trajet,
les lignes du panneau s'affichent sans entrée. Tout reste utilisable au clavier.

## Bout par bout

- **`composants/entete-navigation`** : barre fixe, sans hero donc toujours opaque ; `main` reçoit un
  `padding-top` de sa hauteur. Seule : son balisage ; ajouter `data-bq-entete-hero` s'il y a un hero.
- **`motion/carrousel-anneau`** : les six planches, glisser, flèches, repères, lecture auto, curseur
  « Glisser / Voir ». Elle émet `bq:anneau:change` à chaque changement. Seule : une section
  `data-bq-anneau` et ses figures, rien d'autre.
- **`motion/agrandir-flip`** : il suffit qu'elle soit chargée avant l'anneau. Le clic sur la planche
  de devant l'ouvre dans la scène, avec les pins de `data-bq-flip-pins` ; le panneau reste
  utilisable à côté. Seule : `data-bq-flip` sur une image, un lien ou un bouton.
- **`composants/liste-produits-look`** : trois lignes, choix d'option, ajout d'une ligne ou du
  montage complet (`bq:panier:ajout`). `data-bq-look-ecoute="#ratelier"` limite l'écoute aux pins
  de l'anneau : survoler un pin allume sa ligne, et l'inverse. Seule : `<aside class="bq-look" data-bq-look>`.
- **`composants/selection-locale`** : reçoit `bq:panier:ajout`, garde la liste dans le navigateur,
  affiche le message bref et le dialogue. Sa racine est en fin de page ; le bouton
  `data-bq-selection-ouvre` et le compteur `data-bq-selection-compte` sont dans l'en-tête. Seule :
  la racine, un bouton, un compteur, où l'on veut.
- **`motion/reflet-balayage`** : en mode `manuel` sur le bouton « Sélection », rejoué par
  `bq:panier:ajout` écouté sur `document` : un reflet signale chaque ajout, sans une ligne de JS.
  Seule : `data-bq-reflet` sur un conteneur.

### Colles écrites

- `gabarit.js` : (1) hauteur de la barre des démos vers `--bq-entete-haut` et `--vitrine-barre` ;
  (2) à chaque `bq:anneau:change`, la ligne `data-vitrine-ligne` prend l'identifiant, le prix, les
  tailles, le nom et la photo de la planche de devant, puis `BQ.look.init(panneau).rafraichir()`
  relit les lignes et rejoue leur entrée ; (3) après « Mes photos », la vignette de cette ligne
  reprend la photo posée sur l'anneau.
- `gabarit.css` : grille scène et panneau, hauteur de l'anneau, panneau collant sur bureau et
  amarré sur téléphone, place du bouton « Sélection » dans l'en-tête.

### Contournements

- `entete-navigation` n'a pas d'emplacement pour un bouton qui reste visible quand le menu est
  replié. Le bouton « Sélection » est posé en enfant direct de la barre et replacé par `order` sous
  860px ; sous 480px le mot « Menu » est masqué à l'écran (il reste lu) pour que tout tienne sur une
  ligne. Rien n'est changé dans la pièce.
- La racine de `selection-locale` est hors de l'en-tête : celui-ci se déplace au scroll, et le
  message bref (en position fixe) l'aurait suivi.
- `--bq-look-accent` est déclaré sur `:root` : la feuille du bas de `liste-produits-look` vit dans
  `<body>`, comme le dit son README.
- Avec des photos ordinaires (« Mes photos »), l'anneau montre des rectangles : la variante
  `bq-anneau--cadres` est faite pour elles, le gabarit garde la variante détourée.
