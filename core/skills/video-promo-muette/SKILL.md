---
name: video-promo-muette
description: Fabriquer une vidéo de présentation muette (MP4) à partir d'une page HTML, image par image, de façon déterministe. À utiliser quand un projet a besoin d'une animation de promotion pour les réseaux, Product Hunt ou sa propre page d'accueil, sans caméra, sans montage et sans banque d'images. Couvre le storyboard muet, le moteur de rendu piloté par le temps, l'assemblage ffmpeg, les formats 16:9 et 1:1, et la mise en ligne du lecteur. Né de Terouva (octobre 2026).
---

# Vidéo de promotion muette, fabriquée depuis une page

Une animation de 20 à 30 secondes qui explique un produit, **sans son**, dans la direction
artistique du site. Pas de logiciel de montage : une page HTML où tout est fonction du temps, un
script qui la capture image par image, et ffmpeg qui assemble. Le résultat est un vrai fichier MP4,
publiable partout, et reproductible à l'identique.

## Quand l'invoquer

- Un produit a besoin d'être expliqué en quelques secondes et le texte seul n'y arrive pas.
- Il faut quelque chose à poster sur Product Hunt, LinkedIn, X ou Reddit, où la vidéo passe mieux
  qu'un lien.
- Le site d'accueil gagnerait à montrer le produit en mouvement sans alourdir le chargement.

## Ne pas l'invoquer pour

- Une capture d'écran animée du vrai logiciel : un enregistrement d'écran suffit, et il est plus
  honnête si l'interface existe déjà.
- Une vidéo avec voix off ou musique : ce skill ne produit aucune piste audio.

## Le muet n'est pas un pis-aller

Les vidéos de produit se regardent sans le son dans un fil. Figma, Grammarly et Canva publient des
démonstrations sans commentaire : c'est l'interface qui raconte. Conséquences concrètes :

- **Le texte porte tout.** Chaque plan tient en une phrase, en très gros, lisible sur un téléphone.
- **15 à 30 secondes** pour un réseau social. Au-delà, on perd le spectateur.
- **Un plan, une idée.** Six ou sept plans, pas davantage.
- **Montrer le produit, pas des photographies.** Les emplacements d'image se remplissent avec les
  surfaces réelles du produit, en HTML. Une photo de banque d'images trahit le projet.

## Le squelette d'un récit qui marche

1. **Le problème**, vécu, en trois secondes.
2. **Pourquoi on ne peut pas s'en sortir seul.**
3. **Ce que l'outil fait**, montré en train de se faire, pas décrit.
4. **Le reste du travail qu'il épargne** (un ou deux plans).
5. **Le garde-fou** : ce que l'outil ne fera jamais à votre place. Ce plan rassure plus que tous
   les autres réunis.
6. **La marque** : nom, trois faits vérifiables, adresse.

## Le principe technique : tout est fonction du temps

**Aucun `setTimeout`, aucune animation CSS.** Une seule fonction `rendre(t)` place chaque élément
en fonction de l'instant `t`, et le script de capture l'appelle pour chaque image. Deux
conséquences :

- à 30 images par seconde, on obtient **exactement** 30 images par seconde, sans image sautée,
  quelle que soit la charge de la machine ;
- deux rendus du même fichier donnent le même résultat, donc on peut comparer, corriger, rejouer.

Le fichier `assets/promo.html` est un gabarit complet et commenté : minutage par plan, fonctions
d'amorti, et un mode lecture libre pour vérifier à l'œil dans un navigateur.

## La couleur raconte le récit

Le gabarit reprend les calques du site qu'il annonce : `#champ`, `#chaleur`, `#etoiles`, `#stries`,
`#rideau` (recette dans le skill `rideau-de-lumiere`). Ces calques ne sont pas un décor fixe : leur
intensité suit le scénario.

Sur Terouva, la chaleur orange reste entre 0,12 et 0,18 tant que la vidéo parle du problème, monte à
0,9 à 9,2 secondes quand le produit entre en scène, et finit à 1 sur la marque. Le rideau suit son
propre minutage : bas pendant le problème, levé quand l'outil arrive, à son maximum sur la signature.

```js
const HAUTEUR_RIDEAU = [[0, 0.04], [1.6, 0.32], [7.4, 0.32], [8.8, 0.92], [26.9, 0.92], [28.2, 1.1]];
const CHALEUR = [[0, 0.12], [7.4, 0.18], [9.2, 0.9], [26.9, 0.9], [28.2, 1]];

/** Une valeur qui suit des paliers [instant, valeur], lissée entre deux. */
function paliers(t, points) { … }
```

Tout passe par `paliers(t, points)`, donc le fond reste piloté par le temps comme le reste, et un
rendu partiel à un instant donné montre la bonne couleur.

**Une vitre derrière tout texte posé sur le clair.** La classe `.vitre` donne au texte une pastille
sombre translucide en pilule. Sans elle, deux phrases de la vidéo passaient sous 4,5:1 au moment où
le rideau est levé.

```css
.vitre {
  display: inline-flex;
  padding: 14px 30px;
  border-radius: 999px;
  background: rgb(8 17 32 / 0.6);
  border: 1px solid rgb(255 255 255 / 0.16);
  backdrop-filter: blur(12px);
  text-shadow: none;
}
```

```js
const MINUTAGE = [
  [0.0, 0.7, 3.6, 4.1],   // [apparition, fin d'apparition, début de sortie, fin de sortie]
  …
];
function rendre(t) { /* opacité et position de chaque élément, en fonction de t */ }
```

## Le rendu

`assets/rendre.mjs` pilote un navigateur, capture chaque image et l'envoie dans ffmpeg.

```bash
node scripts/promo/rendre.mjs            # 1920×1080
node scripts/promo/rendre.mjs --carre    # 1080×1080, pour les fils d'actualité
```

Trois décisions à ne pas refaire :

- **`playwright-core`, pas `playwright`.** Le second télécharge 150 Mo de navigateurs. Le script
  balaye le dossier `ms-playwright` de l'utilisateur et réutilise un Chromium déjà installé.
- **Les images ne touchent pas le disque.** Elles partent dans l'entrée standard de ffmpeg
  (`-f image2pipe`). Vingt-quatre secondes en 1920×1080 feraient sinon près d'un gigaoctet de PNG.
- **Attendre les polices** (`document.fonts.ready`) avant la première capture, sinon les premières
  images sortent dans la police de secours.

Réglages de sortie qui lisent partout : `libx264`, `yuv420p`, `-crf 18`, `-movflags +faststart`.

**Le script fabrique aussi la copie du site et son affiche.** En 16:9, il sort le master en 1080p,
puis une copie 720p (`-crf 23`, `+faststart`) et une affiche JPEG prise à un instant choisi, là où
l'image raconte le produit. Plus aucune commande ffmpeg à lancer à la main, et plus de copie
oubliée après une correction du gabarit.

**Le poids dépend de ce qu'il y a dans le fond.** Sur un fond sobre, 29 secondes en 1080p pèsent
environ 1,4 Mo. Un dégradé plein cadre et des stries coûtent cher à l'encodage : la même durée est
passée à 6,4 Mo, et la copie 720p à 2,3 Mo sans perte visible dans le lecteur. Mesurer avant de
promettre un poids.

## Vérifier avant de rendre

Un rendu complet prend plusieurs minutes. Capturer d'abord une dizaine d'instants clés et les
**regarder vraiment** : c'est là qu'on voit un voile trop transparent, une colonne vide, deux
phrases qui commencent pareil. Le gabarit expose `window.rendre(t)`, donc une capture à un instant
précis tient en trois lignes.

## Mettre le lecteur sur le site

- **Un ruban, pas un bloc.** Un grand rectangle avec un bouton au milieu casse la page en deux et
  crie « vidéo ». Une bande fine qui va d'un bord à l'autre, avec l'affiche en filigrane **floutée**
  (sinon on lit le texte de l'image et il concurrence le libellé), s'intègre et sert de respiration.
- **Rien ne démarre sans clic**, et surtout **rien ne se télécharge** : le ruban n'affiche qu'une
  image. Le mégaoctet ne part qu'au premier clic.
- **Le plein écran en est un** : la vidéo occupe l'écran entier, pas un panneau centré avec le site
  autour. Demander aussi `requestFullscreen()`, et fermer le panneau quand on en sort.
- **Pas de morphe** entre le ruban et le plein écran : les deux formats diffèrent, la transition
  déforme (retour R47). Une ouverture franche en 300 ms.
- **Commandes dessinées**, accordées à la dominante de la vidéo. Sur une animation claire, une
  barre sombre pose une bande grise (retour R48).
- **Balisage `VideoObject`** avec `thumbnailUrl`, `contentUrl` et `duration` au format ISO 8601.

## Pièges déjà payés

Voir `docs/RETOURS.md` : R41 (capture image par image), R42 (tuyau ffmpeg), R43 (`playwright-core`),
R47 (transition de vue et formats), R48 (commandes claires sur vidéo claire).
