# Gabarit : planète vivante

## Ce que ça fait

Une page complète pour un jardin d'îles suspendues fictif : un hero où des îles détourées flottent
à trois profondeurs sur un ciel, une scène épinglée où un spécimen tourne sur lui-même entouré de
cartes de données, puis une plongée à travers les nuages qui avance avec le scroll. Rien n'est
recopié : dix pièces de la banque sont chargées depuis leur dossier, `gabarit.css` les place et
`gabarit.js` ne fait que deux petites colles. Thème : `tokens/ciel-vivant`.

## Intégration

Ouvrir `demo.html` (double-clic ou serveur local). Pour en faire un site :

1. Copier les pièces avec `npm run banque-composer -- --pieces gabarits/planete-vivante --vers <dossier>`
   (ou garder les chemins `../../<categorie>/<slug>/<fichier>` tant qu'on travaille dans la banque).
2. Garder `tokens/ciel-vivant/tokens.css` (ou un autre thème), retirer `socle/demo.css` et
   `socle/demo.js`.
3. Écrire le `src` de chaque média directement dans le HTML à la place de `data-gabarit-media`,
   puis supprimer le bloc « médias facultatifs » de `gabarit.js`.
4. Remplacer textes, coordonnées (factices) et chiffres (valeurs d'exemple, marquées comme telles).

### Les médias, et ce qui se passe quand ils manquent

Les médias viennent de `banque/media/` (chemins `../../media/<pack>/<fichier>`). Ceux qui existaient
à l'écriture du gabarit ont un `src` normal. Les autres portent `data-gabarit-media="chemin"` :
`gabarit.js` essaie le chemin au chargement, et la page se replie seule si le fichier n'est pas là.
Dès que le fichier arrive dans son pack, il s'affiche sans rien toucher.

| Emplacement | Fichier | S'il manque |
|---|---|---|
| ciel du hero | `ciels/ciel-cumulus-clair.png` (facultatif) | dégradé de ciel : la teinte d'attente de `composants/photo` |
| îles lointaines | `iles-flottantes/ile-temple.png`, `objets-surreels/bonsai-rocher.png` | l'île disparaît, rien de cassé |
| grande île | `iles-flottantes/ile-mousse-cascade.png` | idem |
| spécimen qui tourne | `rotations/rotation-ile-mousse.mp4` (facultatif) | l'île PNG pivote en CSS, pilotée par `--bq-k` |
| plongée | `scenes-scroll/plongee-nuages.mp4` | dégradé de ciel dans le cadre |

Un fichier absent laisse une ligne « fichier introuvable » dans la console du navigateur : c'est
le navigateur qui la note, la page n'a pas d'erreur de script.

La vidéo de rotation prévue est sur fond blanc : elle est fondue dans la page en
`mix-blend-mode: multiply`. Pour une rotation sur fond noir, poser `tokens/specimen-noir` sur la
section et `--planete-fusion: screen` (ou `normal` si le fond de la section est exactement celui de
la vidéo).

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `--planete-ciel` (sur `.planete-hero`) | dégradé bleu-gris vers `--c-fond` | ciel de secours |
| place et largeur de `.planete-ile--a`, `--b`, `--c` (dans `gabarit.css`) | voir le fichier | composition du hero, bureau et mobile |
| `filter: blur()` de `.planete-ile--a` / `--b` | `2.5px` / `1.5px` | flou des îles lointaines |
| `data-bq-flottant-profondeur`, `-dir`, `-duree` (sur chaque île) | dans le HTML | fuite, grossissement et flottement de chaque île |
| `data-bq-scene-hauteur` (sur `.planete-specimen`) | `360` | longueur de la scène du spécimen, en vh |
| `data-bq-scene="de a"` (vidéo, pivot, cartes, viseur) | voir tableau | plages de la rotation et des entrées |
| `--planete-fusion` (sur `.planete-vitrine__film`) | `multiply` | fusion de la vidéo de rotation avec le fond |
| transformation de `.planete-vitrine__pivot` (dans `gabarit.css`) | 64° de pivot | amplitude du repli PNG |
| `--bq-indicateur-largeur` (sur `.planete-carte`) | `264px` | largeur des cartes |
| `--bq-reperes-x` / `-y` (sur `.planete-vitrine .bq-reperes__groupe`) | `61%` / `46%` | place du viseur |
| `--bq-video-scrub-hauteur` (sur `.planete-plongee`) | `260vh` | longueur de la plongée |

Plages de la scène du spécimen :

| Plage (progression) | Ce qui se passe | Pièce |
|---|---|---|
| 0,06 à 0,94 | le spécimen fait son tour | `video-scrub` ou pivot CSS |
| 0,14 à 0,36 | première carte : entrée, comptage, tracé | `carte-indicateur` |
| 0,20 à 0,30 | le viseur et son étiquette apparaissent | `cadre-reperes` |
| 0,36 à 0,58 | deuxième carte | `carte-indicateur` |
| 0,58 à 0,80 | troisième carte (bureau seulement) | `carte-indicateur` |
| 0,86 à 0,97 | le texte sort | effets de `scene-epinglee` |

Thèmes : tout lit le contrat de variables (`?theme=specimen-noir`, `?theme=aube-pastel`). Sous
820 px : le titre passe en haut du hero et la grande île en bas ; dans la scène, deux cartes
réduites à leur chiffre se rangent côte à côte sous le spécimen.

Mouvement réduit ou sans JS : pas d'épinglage ni de vidéo de rotation. Les îles du hero restent
posées, nettes de leur fuite ; le spécimen est l'île PNG immobile, suivie des trois cartes dans
leur état final ; la plongée devient une image fixe au ratio 16:9 avec son texte dessous.

## Bout par bout

| Bout | Pièce | Comment le reprendre seul |
|---|---|---|
| En-tête transparent sur le hero | `composants/entete-navigation` | `data-bq-entete-hero="#ciel"` |
| Ciel et images détourées | `composants/photo` | `figure.bq-photo[data-bq-photo]` ; pour un PNG détouré : `--bq-photo-teinte: transparent`, `--bq-photo-ajustement: contain` (classe `.planete-detoure`) |
| Îles à trois profondeurs | `motion/flottants` | deux racines, une avant le titre (`--bq-flottants-z: 0`), une après (`2`) |
| Bouton du hero | `composants/boutons` | `a.bq-bouton` |
| Horloge du spécimen | `motion/scene-epinglee` | `section.bq-scene[data-bq-scene]` |
| Coins et viseur de la vitrine | `composants/cadre-reperes` | employé en calque, sans photo : fond et traits repris du thème dans `gabarit.css` |
| Rotation au scroll | `motion/video-scrub` | `data-bq-scene="0.06 0.94" data-bq-scene-piece`, courbe linéaire, caméra immobile |
| Cartes de données | `composants/carte-indicateur` | `data-bq-pilote="externe" data-bq-scene="de a" data-bq-scene-piece` |
| Plongée | `motion/video-scrub` | seule, sans scène : elle s'épingle elle-même |
| Appel de fin | `composants/bandeau-cta` | tel quel |
| Pied | `composants/pied-de-page` | tel quel |

Contournements faits dans le gabarit, sans toucher aux pièces :

- `motion/flottants` attend une `<img>` directement dans `.bq-flottants__bob`. Ici l'image est dans
  un cadre `composants/photo` pour qu'un fichier absent ne laisse rien de cassé ; le cadre fait la
  mise à l'échelle à la place de la règle de la pièce.
- `motion/flottants` ne floute un objet qu'à mesure qu'il part. Le flou permanent des îles
  lointaines est posé sur leur cadre photo, dans `gabarit.css`.
- `motion/video-scrub` n'a pas de réglage de fusion : `mix-blend-mode` est posé sur sa racine, et
  `composants/cadre-reperes` reçoit le fond de la page pour que la fusion ait une couleur dessous.
- `motion/video-scrub`, sans épinglage, garde son contenu en absolu dans un cadre 16:9 : sur mobile
  le texte serait coupé. Le gabarit le remet dans le flux sous l'image.

## Accessibilité et mouvement réduit

Les îles du hero sont décoratives (`aria-hidden`, `alt=""`) ; le spécimen de repli a un vrai texte
alternatif et la vidéo un `aria-label`. Les textes posés sur le ciel ont un halo dans la couleur du
fond ; celui de la plongée tient sur une plaque opaque à 90 %. Les chiffres des cartes sont dans le
HTML et marqués « valeur d'exemple ». Mouvement réduit : voir plus haut.

## Performance

Trois PNG détourés de 2048 px dans le hero : les réduire à la largeur réellement affichée (700 px
en bureau pour la grande île) et les servir en WebP ou AVIF. La vidéo de plongée n'est chargée en
entier qu'à l'approche de sa section ; la vidéo de rotation n'est pas chargée du tout en mouvement
réduit. Une seule boucle rAF par pièce active, arrêtée hors écran.

## Avec React / Next.js

Chaque pièce a son composant dans son propre README (un `useEffect` qui appelle
`BQ.<nom>.init(ref.current)` et renvoie `destroy`). L'ordre de montage n'a pas d'importance : la
scène retrouve le pilote de la vidéo et des cartes dès qu'il existe.
