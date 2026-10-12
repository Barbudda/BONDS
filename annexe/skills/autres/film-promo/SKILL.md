---
name: film-promo
description: Vidéo de présentation muette d'un produit (15 à 45 s, MP4 1080p) construite en HTML piloté par le temps aux couleurs du site, rendue image par image sans dépendance (Chromium de Playwright + ffmpeg), puis intégrée au site par un ruban d'aperçu qui s'agrandit en plein écran au clic. À utiliser quand on demande une vidéo, une animation ou un film promo, un teaser de lancement ou une démo animée pour une landing ou les réseaux.
---

# Film de présentation, rendu en code

Une vidéo promo de SaaS ou de vitrine, faite comme une page web : textes qui bougent, formes,
fausse interface du produit, rendue en MP4 parfait (aucune image sautée), puis posée sur le site
sans l'imposer au visiteur. Éprouvé sur RushPilot le 12/10/2026 : film de 33 s, 60 i/s, 10 Mo,
version web de 3,4 Mo, aperçu de 48 Ko.

## Pourquoi pas Remotion

Remotion fait la même chose en React mais ajoute des paquets et un binaire de composition par
plateforme (et une licence pour les entreprises de plus de 3 personnes). Ici : une page HTML, le
Chromium que Playwright a déjà téléchargé, piloté par le protocole DevTools avec le WebSocket natif
de Node, et ffmpeg (WinGet `Gyan.FFmpeg` sur la machine d'Hugo). Zéro dépendance. Si le projet a
déjà Remotion, s'en servir ; sinon, ce skill.

## Les fichiers

- `template/film.html` : squelette à copier (outils de temps, découpe des titres en mots, aperçu
  avec barre de lecture, `window.__render(t)`, `window.__ready`). Une scène d'ouverture et une fin.
- `render.mjs` : le moteur de rendu. `node render.mjs` (30 i/s), `--fps 60`, `--stills 2,6,13`
  pour des captures PNG de contrôle, `--page`, `--out`, `--width`, `--height` (ex. 1080 x 1920 pour
  du 9:16). Il cherche `chrome.exe` dans `%LOCALAPPDATA%/ms-playwright/chromium-*`.
- `exemple/rushpilot-promo.html` : le film complet de RushPilot (6 scènes, 33 s) comme référence
  de chorégraphie. Ses chemins d'images pointent vers le projet d'origine.
- `references/ruban-plein-ecran.md` : le composant React du ruban d'aperçu et du lecteur qui
  s'agrandit en plein écran (FLIP), avec son CSS.

## Méthode

1. **Lire la charte du projet** (`DESIGN.md`, tokens de `globals.css`, polices locales). Le film
   reprend les couleurs, les polices et les matières du site ; il ne crée pas une seconde identité.
   Polices Google : télécharger le WOFF2 latin dans `promo/fonts/` (le rendu se fait hors ligne).
2. **Écrire le scénario en temps** avant le code, scène par scène, en secondes. Forme qui marche
   pour un SaaS (30 à 35 s) : accroche chiffrée, le problème concret, la marque, la démo de la
   vraie interface en 3 temps, le résultat, la fin avec l'adresse et l'appel à l'action. 15 à 30 s
   pour un teaser réseau, 45 à 90 s pour une explication.
3. **Muet par défaut** : le texte porte tout. Une légende courte par temps fort, en très gros, fin
   de phrase en couleur d'accent.
4. **Ne rien promettre que le produit ne fait pas** : chaque fonction montrée doit exister sur le
   site ou dans la doc. Pas de faux chiffres d'utilisateurs, pas de faux avis, pas de logos d'agences
   ou de marques tierces (leurs noms en texte suffisent). Photos : libres de droits **sans crédit
   obligatoire** (CC0) ; une photo CC BY-SA impose un crédit dans la vidéo.
5. **Animer avec la charte d'animation** (`emil-animate`) : entrée `cubic-bezier(0.23, 1, 0.32, 1)`,
   déplacement à l'écran `cubic-bezier(0.77, 0, 0.175, 1)`, linéaire pour les barres de
   progression, décalage de 30 à 80 ms entre éléments, jamais `scale(0)` (partir de 0,94 à 0,97).
   Mots qui montent dans leur fenêtre (`.w` en `overflow: hidden`), compteurs qui défilent, titre
   tapé lettre par lettre avec un curseur, coches qui passent au vert après un anneau qui tourne.
6. **Tout est fonction de `t`** : aucune transition ni animation CSS, aucun `Date.now()`. C'est ce
   qui rend le rendu exact. Les éléments invisibles passent en `visibility: hidden`.
7. **Contrôler par captures** avant le rendu complet : `--stills` aux temps forts puis aux
   transitions, assemblées en planche avec ffmpeg (`xstack`) pour les lire en une image. Pièges vus :
   - deux titres qui se chevauchent pendant une transition (décaler l'entrée du suivant) ;
   - un fondu enchaîné entre deux fenêtres superposées fait sale : pousser l'une à gauche et faire
     entrer l'autre par la droite ;
   - une image d'arrière-plan absente (taille de fichier qui n'existe pas) laisse un rectangle gris ;
   - des guillemets doubles dans un `style="background-image:url(\"…\")"` injecté par `innerHTML`
     cassent l'attribut : écrire `url('…')`.
8. **Rendre** : `node promo/render.mjs --fps 60` (environ 6 min pour 33 s sur la machine d'Hugo).
   Garder la sortie hors de git (`promo/out/`) et le dossier hors du déploiement (`.vercelignore`).
9. **Versions dérivées avec ffmpeg** :
   - web : `-r 30 -c:v libx264 -preset veryslow -crf 23 -pix_fmt yuv420p -movflags +faststart -an` ;
   - aperçu en boucle : 6 s du passage le plus parlant, `scale=480:270`, `-crf 27` (environ 50 Ko) ;
   - affiches : une image clé en WebP (`-c:v libwebp -quality 80`).

## Sur le site

Ce qu'Hugo veut, et ce qui a été refusé :
- refusé : un petit lien « Watch the video » (personne ne le voit) ; un gros bloc avec un bouton
  lecture au milieu de la page (lourd et laid) ; tout lancement sans clic du visiteur ;
- retenu : un **ruban d'aperçu** (vignette vivante de 6 s + deux lignes de texte) là où l'œil
  arrive après le titre du hero (en tête de la colonne de droite), qui au clic **s'agrandit jusqu'à
  remplir l'écran** sur fond sombre puis lance le film. Voir `references/ruban-plein-ecran.md`.

Règles du ruban : l'aperçu se charge après l'événement `load` (LCP intact) et jamais si
`prefers-reduced-motion` ou `saveData` ; le film complet n'est téléchargé qu'au clic ; Échap, la
croix ou un clic sur le fond referment en sens inverse et mettent en pause ; le focus revient au
ruban ; une description texte du film pour les lecteurs d'écran (`aria-describedby`).

## Vérifier

- Planche de captures relue, puis `ffprobe` (durée, i/s, taille).
- Sur le site, avec Playwright : aucune requête vers le film avant le clic, lecture après le clic,
  pause à la fermeture, pas de débordement à 360 px. Tester sur `127.0.0.1` : le navigateur de
  Playwright peut garder l'ancienne page en cache sous `localhost`.
