# Source B : portfolio de créateur 3D (mécaniques extraites)

Fiche technique tirée d'un prompt fourni par Hugo (React + Framer Motion + Tailwind). La banque
est en vanilla : on garde les **mécaniques et leurs valeurs**, pas la pile ni les visuels d'origine
(URL externes, dégradé violet du bouton, police unique) qui n'entrent pas dans la banque.

## Hero : titre géant + portrait détouré aimanté
- Plein écran (h-screen), colonne flex. Barre de navigation en haut (4 liens répartis en
  space-between, majuscules, letter-spacing large, opacité .7 au survol).
- Titre h1 très gros, une seule ligne, `font-size` 14vw → 17.5vw selon la largeur, line-height 1,
  nowrap, dans un conteneur overflow hidden, remonté légèrement (-mt) sous la navigation.
- Bas du hero : phrase courte en majuscules légères à gauche (font-size clamp(.75rem, 1.4vw, 1.5rem),
  max-width 160 → 260px), bouton de contact à droite.
- Portrait détouré (PNG transparent) centré en absolu, z-index au-dessus du titre, largeur 280 →
  520px ; mobile : centré verticalement ; dès 640px : posé en bas. Il passe devant le titre.
- Effet aimant sur le portrait : actif quand le curseur est à moins de `padding` = 150px du bord ;
  translate3d((mx - cx)/strength, (my - cy)/strength, 0) avec strength 3 ; transition d'entrée
  `transform .3s ease-out`, de sortie `transform .6s ease-in-out` ; will-change transform.
- Entrées en fondu décalées : nav delay 0 (y -20), titre .15 (y 40), texte .35 (y 20), bouton .5
  (y 20), portrait .6 (y 30). Fondu : whileInView une fois, marge 50px, durée .7 s, courbe [.25,.1,.25,1].

## Deux rangées d'images qui défilent avec le scroll
- Section padding-top généreux. 21 visuels répartis en deux rangées (11 / 10), chaque rangée
  **triplée** pour un défilement sans trou.
- Décalage : `offset = (scrollY - sectionTop + innerHeight) * 0.3`. Rangée 1 :
  `translateX(offset - 200)` (vers la droite) ; rangée 2 : `translateX(-(offset - 200))` (vers la gauche).
- Tuiles 420 x 270px, radius 16px, object-fit cover, lazy ; gap 12px ; will-change transform ;
  écouteur de scroll passif.

## « À propos » : texte qui s'allume lettre par lettre
- Titre géant centré, quatre objets décoratifs (PNG détourés) dans les coins qui entrent par les
  côtés (x ±80, durée .9 s, délais .1 / .15 / .25 / .3).
- Paragraphe centré (max-width 560px, font-size clamp(1rem, 2vw, 1.35rem)) : chaque caractère passe
  d'opacité .2 à 1 selon la progression de scroll du paragraphe, offset ['start 0.8', 'end 0.2']
  (0 quand le haut du paragraphe est à 80 % de l'écran, 1 quand son bas est à 20 %). Le caractère i
  s'allume sur la plage [i/n, (i+1)/n]. Technique : caractère fantôme invisible pour réserver la
  place + caractère animé en absolu par-dessus.

## Services : grande liste numérotée
- Section claire aux coins supérieurs arrondis (40 → 60px). 5 lignes : numéro énorme
  (clamp(3rem, 10vw, 140px), font-black) à gauche, nom (clamp(1rem, 2.2vw, 2.1rem), majuscules) et
  description (clamp(.85rem, 1.6vw, 1.25rem), opacité .6) à droite ; filets 1px ; padding 32 → 48px ;
  entrée décalée de i*0.1 s.

## Projets : cartes qui s'empilent
- Section sombre aux coins arrondis, remontée de -40 → -56px sur la précédente (z-index 10).
- 3 cartes sticky (top 96 → 128px) dans un conteneur de 85vh chacune ; chaque carte décalée de
  index*28px vers le bas ; elle rétrécit vers `targetScale = 1 - (total - 1 - index) * 0.03` pendant
  que la suivante monte.
- Carte : coins 40 → 60px, bordure 2px claire. Haut : numéro énorme, catégorie, nom, bouton
  « Voir le projet » contour. Bas : grille 40 % / 60 % ; colonne gauche 2 images empilées
  (hauteurs clamp(130px, 16vw, 230px) et clamp(160px, 22vw, 340px)), colonne droite 1 grande image ;
  toutes très arrondies.

## Panneaux qui se chevauchent
- Alternance de sections claires et sombres dont les coins supérieurs sont arrondis et qui
  remontent sur la précédente (marge négative) : chaque section « recouvre » la précédente.
