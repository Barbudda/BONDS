# Gabarit : monde en couches

## Ce que ça fait

Une page complète pour une maison d'hôtes fictive : une scène épinglée empile huit couches de décor
(ciel, montagnes lointaines, brume, île lointaine, montagnes proches, grande île, oiseaux,
feuillage) qui se déplacent chacune à sa vitesse quand on défile, et trois textes qui entrent et
sortent entre ces couches. Six pièces de la banque sont chargées depuis leur dossier ;
`gabarit.css` place les couches, `gabarit.js` ne fait que deux petites colles. Thème :
`tokens/aube-pastel`.

## Intégration

Ouvrir `demo.html` (double-clic ou serveur local). Pour en faire un site :

1. Copier les pièces avec `npm run banque-composer -- --pieces gabarits/monde-en-couches --vers <dossier>`
   (ou garder les chemins `../../<categorie>/<slug>/<fichier>` tant qu'on travaille dans la banque).
2. Garder `tokens/aube-pastel/tokens.css` (ou un autre thème), retirer `socle/demo.css` et
   `socle/demo.js`.
3. Écrire le `src` de chaque couche directement dans le HTML à la place de `data-gabarit-media`,
   puis supprimer le bloc « médias facultatifs » de `gabarit.js`.
4. Remplacer textes et coordonnées (factices).

Une couche est un cadre `composants/photo` avec ses réglages en `style` :

```html
<figure class="bq-photo monde-couche" data-bq-photo data-bq-photo-ton="non"
        style="--z: 3; --dx: -7%; --dy: 4%; --zoom: 0.12; --px: -14px">
  <img src="brume-bande.png" width="2688" height="1520" alt="" decoding="async">
</figure>
```

Un texte est un calque de la scène, rangé dans la pile par `--bq-scene-z` :

```html
<div class="bq-scene__calque monde-texte" style="--bq-scene-z: 6"
     data-bq-scene="0.32 0.44" data-bq-scene-sortie="0.56 0.68" data-bq-scene-effet="fondu monte flou">…</div>
```

### Les couches, et ce qui se passe quand un fichier manque

Les médias viennent de `banque/media/`. Ceux qui existaient à l'écriture du gabarit ont un `src`
normal ; les autres portent `data-gabarit-media="chemin"`, essayé au chargement par `gabarit.js`.
Dès que le fichier arrive dans son pack, il s'affiche sans rien toucher.

| `--z` | Couche | Fichier | S'il manque |
|---|---|---|---|
| 0 | ciel | `ciels/ciel-aube-pastel.png` (facultatif) | dégradé d'aube (`--monde-ciel`) |
| 1 | montagnes lointaines | `plans-decor/montagnes-loin.png` (facultatif) | silhouette découpée, teinte `--monde-monts-loin` |
| 3 | brume | `plans-decor/brume-bande.png` | rien |
| 4 | île lointaine | `iles-flottantes/ile-temple.png` | rien |
| 5 | montagnes proches | `plans-decor/montagnes-proches.png` (facultatif) | silhouette découpée, teinte `--monde-monts-proches` |
| 7 | grande île | `iles-flottantes/ile-mousse-cascade.png` | rien |
| 8 | oiseaux | `plans-decor/oiseaux-vol.png` | rien |
| 9 | feuillage d'avant-plan | `plans-decor/feuillage-cadre-bas.png` (facultatif) | rien |

Les textes sont en 6 (titre, phrase du milieu) et en 10 (fin) : devant les montagnes, la brume et
l'île lointaine, derrière la grande île, les oiseaux et le feuillage, qui passent devant eux. Un
fichier absent laisse une ligne « fichier introuvable » dans la console du navigateur : c'est le
navigateur qui la note, la page n'a pas d'erreur de script.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-scene-hauteur` (sur `.monde`) | `520` | longueur du trajet, en vh |
| `--z` (sur une couche) | 0 à 9 | rang dans la pile |
| `--dx` / `--dy` (sur une couche) | `0%` | déplacement à la fin du trajet, en part de la taille de la couche |
| `--zoom` (sur une couche) | `0` | agrandissement à la fin du trajet (0,5 : une fois et demie) |
| `--px` (sur une couche) | `0px` | suivi du pointeur ; plus la couche est proche, plus la valeur est grande |
| `--bq-scene-z` (sur un texte) | 6, 6, 10 | rang du texte dans la pile des couches |
| `data-bq-scene` / `data-bq-scene-sortie` (sur un texte) | voir tableau | plages d'entrée et de sortie |
| `--monde-ciel` | dégradé lilas, rose, pêche | ciel de secours |
| `--monde-monts-loin` / `--monde-monts-proches` | tirées du thème | teintes des silhouettes de secours |
| `--monde-decoupe` (sur une couche de montagnes) | polygone dans `gabarit.css` | profil de la silhouette de secours |
| `--monde-halo` | fond du thème, 26px | halo de lecture des textes |
| place et largeur de `.monde-ile--loin`, `--proche` | dans `gabarit.css` | composition, bureau et mobile |

| Plage (progression) | Ce qui se passe |
|---|---|
| 0 à 1 | toutes les couches avancent, chacune selon `--dx`, `--dy`, `--zoom` |
| 0 à 0,22 | le titre est là, puis sort (0,10 à 0,22) |
| 0,32 à 0,68 | la phrase du milieu entre puis sort |
| 0,5 | la brume est au plus dense |
| 0,76 à 0,90 | le texte de fin et son bouton entrent, sur un voile clair |

Thèmes : tout lit le contrat de variables (`?theme=ciel-vivant`, `?theme=specimen-noir`) ; les
silhouettes et le halo suivent, seul le dégradé du ciel de secours garde ses teintes d'aube
(`--monde-ciel` à remplacer). Sous 820 px : îles, oiseaux et brume sont replacés pour un écran
vertical, les titres baissent d'un cran, le texte de fin passe en haut.

Mouvement réduit ou sans JS : pas d'épinglage. Le décor devient un tableau fixe (16:9, 4:5 sur
mobile) où les couches sont à leur place de départ, puis les trois textes se lisent dessous, de
haut en bas.

## Bout par bout

| Bout | Pièce | Comment le reprendre seul |
|---|---|---|
| En-tête transparent sur la scène | `composants/entete-navigation` | `data-bq-entete-hero="#monde"` |
| Horloge | `motion/scene-epinglee` | `section.bq-scene[data-bq-scene]` ; les couches lisent `--bq-scene-p`, `--bq-sx`, `--bq-sy` |
| Couches | `composants/photo` | une `figure.bq-photo.monde-couche` par plan, plus les quinze lignes de `gabarit.css` sous « Les couches » et « Épinglée » |
| Entrées et sorties des textes | effets prêts de `motion/scene-epinglee` | `data-bq-scene-effet="fondu monte flou"` |
| Boutons | `composants/boutons` | `a.bq-bouton` |
| Appel de fin | `composants/bandeau-cta` | tel quel |
| Pied | `composants/pied-de-page` | tel quel |

Contournements faits dans le gabarit, sans toucher aux pièces :

- `motion/scene-epinglee` ne distribue `--bq-k` qu'aux enfants qui ont une plage. Les couches
  avancent sur tout le trajet : elles lisent directement `--bq-scene-p`, hérité de la racine, ce
  qui évite de marquer chaque couche.
- `composants/photo` montre une teinte d'attente rectangulaire. Pour les montagnes, le gabarit
  découpe cette teinte en silhouette (`clip-path`) tant que l'image n'est pas chargée, et retire la
  découpe dès qu'elle l'est.
- Le conteneur du décor passe en `display: contents` quand la scène est épinglée : couches et
  textes partagent alors la même pile, ce qui permet aux textes de passer entre deux couches.

## Accessibilité et mouvement réduit

Tout le décor est décoratif : conteneur `aria-hidden`, `alt=""`. Les textes sont écrits dans
l'ordre de lecture et restent lisibles sans JS. Sur le décor, ils portent un halo dans la couleur
du fond, et le texte de fin arrive sur un voile clair à 88 %. Mouvement réduit : voir plus haut.

## Performance

Huit couches, chacune déplacée par `transform` seul ; la scène n'écrit que trois variables par
image. Les plans 16:9 font 2688 px de large : les réduire à 1920 px et les servir en WebP ou AVIF
avec alpha. Garder le flou (`filter`) sur une seule couche, la plus petite.

## Avec React / Next.js

Voir le composant `Scene` du README de `motion/scene-epinglee` : les couches et les textes sont
ses enfants, sans aucun script de plus. `BQ.photo.init(ref.current)` dans un `useEffect` pour les
teintes d'attente.
