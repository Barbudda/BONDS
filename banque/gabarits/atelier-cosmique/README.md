# Gabarit : atelier cosmique

## Ce que ça fait

Une page complète de studio créatif sombre, faite uniquement de pièces de la banque : ouverture
sur des rubans de soie, une éclipse qui se forme en particules dans une scène épinglée, une carte
du ciel explorée par une bille de verre, une méduse qui traverse une seconde scène, puis un
croquis que l'encre transforme en rendu. Chaque bout se reprend seul.

## Quand s'en servir / quand l'éviter

- Oui : studio d'image ou de motion, scénographie, musique, évènement nocturne, lancement d'un
  produit qui se raconte en trois temps.
- Non : un site de service local à lire vite (deux scènes épinglées allongent le défilement) ; un
  thème clair (la page est pensée sombre : lueurs, rubans et particules perdent leur contraste).

## Intégration

Ouvrir `demo.html`. Le gabarit charge les pièces par chemin relatif (`../../motion/...`), sans
copie. Pour l'emporter dans un projet :

```bash
npm run banque-composer -- --pieces gabarits/atelier-cosmique --vers ../MonProjet/public/bq --assembler
```

Ordre des scripts : les pièces d'abord, `gabarit.js` en dernier. Thème : `tokens/specimen-noir`.

### Bout par bout

| Section | Pièces | Ce qu'elles font ici | Reprendre seul |
|---|---|---|---|
| En-tête | `composants/entete-navigation` | barre transparente sur l'ouverture, puis opaque | le bloc `<header class="bq-entete">` |
| 1. Ouverture | `fonds/soie`, `fonds/grain`, `composants/boutons` | rubans aux couleurs du thème, grain clair par-dessus, voile sous le titre | `<div data-bq-soie>` dans une section `position: relative; isolation: isolate` |
| 2. Éclipse | `motion/scene-epinglee`, `motion/particules-image`, `motion/mots-nets` | la scène donne l'heure : l'image se forme de 3 % à 44 %, la phrase s'écrit de 40 % à 58 %, tout repart après 80 % | la `<figure data-bq-particules>` sans les attributs `data-bq-scene*` suit sa propre traversée de l'écran |
| 3. Carte | `motion/orbe-verre` | la bille suit le pointeur sur la carte, le texte reste au-dessus | la `<figure data-bq-orbe>` telle quelle |
| 4. Bassin | `motion/scene-epinglee`, `motion/meduse-scroll` | la méduse est un calque piloté (`data-bq-scene="0 1" data-bq-scene-piece`), trois étapes entrent et sortent | hors scène, `<section data-bq-meduse>` s'épingle toute seule |
| 5. Rendu | `motion/revele-encre` | le croquis dessous, le rendu dessus, découvert par l'encre | la `<figure data-bq-encre>` telle quelle |
| Fin | `composants/bandeau-cta`, `composants/pied-de-page` | appel et coordonnées | les blocs `.bq-cta` et `.bq-pied` |

### Médias

Le gabarit marche sans aucun média généré : quatre visuels dessinés pour lui sont dans
`visuels/` (éclipse, carte du ciel, croquis et rendu d'une planète). La méduse vient du pack
`media/objets-surreels`.

Les médias d'espace qui n'existent pas encore passent par `data-gabarit-media="chemin"` :
`gabarit.js` essaie le fichier au chargement.

| Élément | Média essayé | S'il manque |
|---|---|---|
| Boucle du hero | `media/boucles-abstraites/nebuleuse-derive.mp4` | la soie reste seule, pas de bouton pause |
| Image de l'éclipse | `media/espace/eclipse-anneau.png` | `visuels/eclipse.svg` |
| Fond de la bille | `media/espace/nebuleuse-rose.png` | `visuels/carte-ciel.svg` |

Une image de secours est déjà dans le `src` : si le média charge, il la remplace et la pièce se
reconstruit seule (elle écoute `load`). Sur un vrai site, écrire le `src` directement et supprimer
ce bloc de `gabarit.js`. La console signale chaque fichier essayé et absent : c'est attendu.

### Ouvert en double-clic (file://)

Un navigateur interdit alors de lire les pixels d'une image locale. Deux pièces changent de rendu,
sans rien casser : `particules-image` passe en carreaux (mosaïque) et `orbe-verre` passe à sa bille
CSS (loupe sans réfraction). Servie en http, la page montre les points et le shader.

## Réglages

| Réglage | Défaut | Effet |
|---|---|---|
| `data-bq-scene-hauteur` (sur `.cosmos-eclipse`) | `420` | longueur de la scène de l'éclipse, en vh |
| `data-bq-scene-hauteur` (sur `.cosmos-bassin`) | `380` | longueur de la scène du bassin, en vh |
| `data-bq-scene="de a"`, `data-bq-scene-sortie="de a"` | voir le balisage | plages de chaque bloc dans sa scène |
| `data-gabarit-media="chemin"` | trois médias d'espace | média facultatif essayé au chargement |
| `--bq-soie-voile` (sur le hero) | `0.3` | calme les rubans sous le titre |
| `--bq-grain-opacite` (sur le hero) | `0.16` | intensité du grain |
| `--bq-meduse-taille`, `--bq-meduse-lueur` (sur `.cosmos-bassin`) | `clamp(210px, 30vw, 440px)`, `--c-focus` | taille de la méduse, couleur de sa traîne |
| `--bq-orbe-voile` (sur `.cosmos-carte__orbe`) | `0.78` | voile sous le texte de la carte |
| `--bq-encre-couleur` (sur `.cosmos-rendu__image`) | `--c-focus` | liseré de l'encre |

Les réglages propres à chaque pièce sont dans sa notice.

## Variantes

- Une seule scène : supprimer la section du bassin, ou sortir la méduse de la scène pour la
  laisser s'épingler seule.
- Autre thème sombre : `tokens/nuit-cuivre`. Les rubans, l'encre et la traîne suivent l'accent et
  la couleur de focus du thème ; le dégradé du bassin est écrit en dur dans `gabarit.css`.

## Accessibilité et mouvement réduit

Avec `prefers-reduced-motion: reduce` : aucune scène n'est épinglée, tout s'empile dans l'ordre du
document. L'éclipse est une image fixe, la phrase est écrite, la bille est posée et immobile, la
méduse est posée dans un cadre court, le croquis passe au rendu par un fondu (survol ou bouton),
la soie est figée et la boucle vidéo n'est pas téléchargée. Sans JS, même lecture. Titres dans
l'ordre (un `h1`, des `h2`, deux `h3` dans le bassin), lien d'évitement, bouton pause pour la
boucle du hero quand elle existe.

## Performance

Deux canvas 2D (particules, traîne), un petit canvas WebGL (bille), un WebGL plein cadre (soie),
un canvas 2D à la demande (encre). Chaque boucle s'arrête hors écran : il n'y a jamais plus de
deux pièces actives à la fois. Sur mobile, les particules sont plafonnées à 6000 points.

## Contournements notés

- `motion/mots-nets` découpe le texte en mots : une ponctuation placée juste après une balise en
  ligne (`</em>,`) devient un mot à part et peut passer seule à la ligne. La phrase de l'éclipse
  est écrite sans virgule après son `<em>`.
- `fonds/soie` relit ses couleurs quand un de ses attributs change, pas quand le thème change :
  `gabarit.js` touche un attribut après un changement de thème dans la barre des démos (inutile
  sur un vrai site, qui n'a qu'un thème).
- `motion/scene-epinglee` cache un enfant tant que son entrée vaut 0 : les particules et la méduse
  portent `data-bq-scene-garde` pour rester visibles (nuage de départ, méduse hors plage).

## La démo

Studio, adresse et projets sont fictifs. Visuels dessinés pour le gabarit ou générés (pack
`media/objets-surreels`).
