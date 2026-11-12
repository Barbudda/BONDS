# Gabarit : histoire épinglée

## Ce que ça fait

Une page complète pour un atelier de shape fictif : une scène épinglée de 600vh raconte une planche
(vidéo qui avance avec le scroll, tirages qui s'écartent, phrase qui sort du flou, brume, détails
cliquables, carte de chiffres), puis un panneau glisse par-dessus avec trois cartes, quatre
compteurs et le pied de page. Rien n'est recopié : treize pièces de la banque sont chargées depuis
leur dossier, `gabarit.css` les place et `gabarit.js` ne fait que deux petites colles.

## Intégration

Ouvrir `demo.html` (double-clic ou serveur local). Pour en faire un site :

1. Copier les pièces avec `npm run banque-composer -- --pieces gabarits/histoire-epinglee --vers <dossier>`
   (ou garder les chemins `../../<categorie>/<slug>/<fichier>` tant qu'on travaille dans la banque).
2. Charger un thème de `tokens/` à la place de `socle/demo.css`, retirer `socle/demo.js`.
3. Donner un `src` (et un `poster`) à la balise `<video>` de la scène, puis supprimer le bloc
   « travelling » de `gabarit.js` : il ne sert qu'à fabriquer une vidéo de démonstration.
4. Remplacer textes, photos, coordonnées (factices) et chiffres (d'exemple).

L'ordre de la page : `entete-navigation`, puis `<main>` avec la scène (`.bq-scene.histoire`) et le
panneau (`.bq-superposees__panneau--sur-scene.suite`), puis `pied-de-page`. Dans la scène, chaque
calque porte sa plage `data-bq-scene="de a"` et, s'il doit repartir, `data-bq-scene-sortie="de a"`.

| Plage (progression) | Ce qui se passe | Pièce |
|---|---|---|
| 0 à 0,10 | titre et repères visibles, puis ils sortent | effets de `scene-epinglee`, `cadre-reperes` |
| 0,02 à 0,22 | les trois tirages s'écartent | `flottants` |
| 0,05 à 0,72 | la vidéo avance | `video-scrub` |
| 0,16 à 0,42 | la phrase sort du flou puis repart | `mots-nets` (net) |
| 0,38 à 0,74 | le banc de brume entre et s'efface | `brume` |
| 0,45 à 0,68 | la planche et ses points, le paragraphe qui s'écrit | `points-chauds`, `mots-nets` (ecrit) |
| 0,72 à 0,92 | titre de fin, carte qui compte et se trace | `carte-indicateur` |
| fin | le panneau recouvre la scène | `sections-superposees` |

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-scene-hauteur` (sur `.histoire`) | `600` | longueur de l'histoire en vh |
| `data-bq-scene` / `data-bq-scene-sortie` (sur chaque calque) | voir tableau | plages d'entrée et de sortie |
| opacité de `.histoire__voile` (dans `gabarit.css`) | `0.46 + p x 0.3` | voile aux couleurs du thème entre la vidéo et le texte |
| `--histoire-halo` | fond du thème, 22px | halo de lecture des textes posés sur l'image |
| `--bq-brume-largeur`, `-hauteur`, `-y` (sur `.histoire__brume`) | `68vw`, `80vh`, `8vh` | taille et place du banc de brume |
| `--bq-reperes-x` / `-y` (sur `.histoire__reperes .bq-reperes__groupe`) | `60%` / `72%` | place du viseur |
| `style` de chaque `.bq-flottants__objet` | dans le HTML | place et largeur des tirages |
| `--bq-points-ratio` (sur `.histoire__planche`) | `4 / 5` (`1 / 1` sous 820px) | cadre de la planche |
| `--bq-superposees-z` (sur `.suite`) | `5` | le panneau passe au-dessus de la scène |
| `--bq-pied-colonnes` | `2` | colonnes de liens du pied |

Thèmes : tout lit le contrat de variables (`?theme=maree`, `?theme=nuit-cuivre`). Sous 820px, le
détail et la fin passent en une colonne, les cartes aussi, les chiffres en deux colonnes.

Mouvement réduit ou sans JS : pas d'épinglage. La vidéo devient une image fixe, puis le titre, la
phrase, la planche et ses points, le paragraphe, la carte et le panneau se lisent de haut en bas.
Tirages, brume, repères et voile sont masqués.

## Bout par bout

Pour chaque pièce : ce qu'elle fait ici, et comment la reprendre seule.

- **`composants/entete-navigation`** : barre fixe, transparente tant que la scène passe dessous
  (`data-bq-entete-hero="#histoire"`). Seule : son balisage tel quel, avec le sélecteur de votre hero.
  `gabarit.js` la cale sous la barre des démos (`--bq-entete-haut`), à retirer sur un site.
- **`motion/scene-epinglee`** : l'horloge. Elle n'anime rien, elle donne `--bq-k`, `--bq-sortie`,
  `--bq-sx`, `--bq-sy` aux calques et appelle le pilote des pièces marquées `data-bq-scene-piece`.
  Seule : une section `data-bq-scene` et des calques avec `data-bq-scene-effet`.
- **`motion/video-scrub`** : le fond. Marquée `data-bq-scene-piece`, elle remplit la scène et reçoit
  sa progression. Seule : retirer les attributs `data-bq-scene*`, elle suit alors son propre scroll
  (`--bq-video-scrub-hauteur`).
- **`composants/cadre-reperes`** : les quatre coins, le viseur et la plaque de texte du début.
  Ici en calque, sans photo à elle (voir « Contournements »). Seule : une `<figure class="bq-reperes">`
  avec son `<img>`.
- **`motion/flottants`** : trois tirages (variante `--photo`) qui partent vers l'objectif entre 2 %
  et 22 %. `data-bq-scene-garde` les laisse visibles avant leur plage. Seule : retirer les attributs
  de scène, elle prend la part de sa racine déjà sortie de l'écran.
- **`motion/mots-nets`** : deux fois. `net` pour la phrase (entrée et sortie données par la scène),
  `ecrit` pour le paragraphe. Seule : `data-bq-mots-nets` sur n'importe quel titre ou paragraphe.
- **`fonds/brume`** : un banc qui entre par la gauche. Elle lit `--bq-k`, et son opacité suit
  `--bq-sortie` par un `style` en ligne. Seule : `<div data-bq-brume>` dans un parent positionné.
- **`composants/points-chauds`** : la planche et ses trois détails. `data-bq-pilote="externe"` et
  `data-bq-scene-piece` : la scène fait apparaître les points un à un ; l'entrée du cadre lui-même
  est une ligne de `gabarit.css`. Seule : retirer ces attributs, les points apparaissent à l'écran.
- **`composants/carte-indicateur`** : entrée, comptage et tracé conduits par la scène (mêmes deux
  attributs). Seule : sans eux, elle se joue une fois à son arrivée à l'écran.
- **`composants/sections-superposees`** : un seul panneau `--sur-scene`, qui remonte de 30vh sur la
  fin de la scène. Seule : un conteneur `bq-superposees` et plusieurs panneaux.
- **`motion/inclinaison`** : les trois cartes suivent le pointeur. La carte fournit son fond, son
  rayon et `overflow: hidden` (`.suite__carte`). Seule : `data-bq-inclinaison` sur une carte.
- **`motion/compteur`** : quatre nombres comptent une fois. L'unité est dans le `<dt>`, pas dans le
  nombre, pour que les colonnes ne se chevauchent pas. Seule : `<span data-bq-compteur>`.
- **`composants/pied-de-page`** : adresse, horaires, deux colonnes de liens, mot-signature. Seule :
  son balisage, CSS uniquement.

### Colles écrites

- `gabarit.css` : placement des calques, voile et halo, entrée du cadre de la planche, grilles du
  panneau, version une colonne.
- `gabarit.js` : (1) hauteur de la barre des démos vers `--bq-entete-haut` ; (2) fabrication d'un
  travelling de trois secondes à partir du poster de la vidéo (canvas et MediaRecorder), rejoué
  quand « Mes photos » change le poster. En `file://` ou sans MediaRecorder, le poster reste.

### Contournements

- `cadre-reperes` est faite pour entourer sa propre photo. Posée en calque sur la vidéo, son fond
  est neutralisé et ses couleurs internes (`--bq-reperes-trait`, `--bq-reperes-texte`,
  `--bq-reperes-plaque`) sont rebranchées sur le thème dans `gabarit.css` : la pièce n'a pas de
  réglage documenté pour cela.
- `points-chauds` pilote ses points mais pas l'apparition de son cadre : dans une scène, le fondu
  du cadre est écrit dans `gabarit.css` à partir de `--bq-k`.
- Sans épinglage, le panneau `--sur-scene` remonte quand même de 30vh : la scène reçoit un
  `padding-bottom` équivalent pour que la carte ne soit pas recouverte.
