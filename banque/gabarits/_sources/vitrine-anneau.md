# Source C : vitrine en anneau 3D « essayer le look » (mécaniques extraites)

Fiche technique tirée d'un prompt fourni par Hugo (section Shopify d'une boutique de mode). On garde
les **mécaniques et leurs valeurs**. Marque, logo, produits, prix, liens de boutique et URL d'images
sont volontairement absents : la banque met en scène les visuels du projet (planches de surf,
produits détourés, silhouettes) avec un contenu neutre.

## Mise en page (bureau ≥ 1100px)
- Cadre = hauteur de la fenêtre moins l'en-tête (`max(380, innerHeight - hauteurEntete)`).
- Grille `minmax(0,1fr) 380px` : à gauche la scène (titre, scène, contrôles, visionneuse), à droite
  le panneau « Dans ce look » (filet gauche 1px).
- Phone (≤ 749px) : colonne ; la scène fait 1,09 x la hauteur d'écran ; le panneau s'amarre en bas
  (margin-top -20px, coins 20px) et ses lignes deviennent un carrousel horizontal à aimantation.

## Corps et état
- n visuels ; N = n * ceil(8/n) corps (12 pour 6) : les corps n..N-1 sont des clones (images lazy).
- État : `index` (0..n-1), `target` (position continue, peut dépasser n ou être négative), `cur`, `vel`.
- Ressort « équilibré » : K = 95, C = 2√K ≈ 19.49 (amortissement critique), décalage .04 s par rang.
- Entrée : cur part de -1.15 (0 en mouvement réduit) et tourne de 1.15 pas jusqu'à 0.
- Chaque corps : absolute left 0 bottom 0, transform-origin 50% 100%, figure au ratio .5625 (9:16),
  hauteur `--rw-model-h`, image `object-fit: contain; object-position: 50% 100%`, ombre de contact
  radiale floue sous les pieds (bottom 0, 150 % de large, 9 % de haut, blur 2px).

## Mesures
- `fs` = 1.08 en anneau (le visuel actif est 8 % plus grand), 1 sinon.
- Hauteur du visuel : anneau `max(200, round((H - 34 - 18) / 1.08))` ; ligne (phone) `max(200, round(H - 24 - 18))`.
- Ancre du visuel « héros » : anneau hx = .5W, hy = 34px ; ligne (phone) hx = .3W, hy = 22px.

## Placement `put(s, x, bottom, scale, opacity, blur, z)`
- Hors écran (x ± w*scale/2 au-delà de -4 / W+4) → opacité 0.
- `transform: translate3d(x px, -bottom px, 0) translateX(-50%) scale(scale)` ; opacité à 3 décimales ;
  visibility hidden sous .01 ; pointer-events none sous .5 ; `filter: blur(b px)` arrondi à .1,
  écrit seulement s'il change, retiré sous .05.

## Anneau (bureau)
- cx = .5W, R = .62W, P = 1.65W, sol = H - 34, horizon = .36H, unité = max(120, .3W), pas = 2π/12.
- Pour chaque corps a : φ = ((a - cur)·pas) mod 2π ramené dans (-π, π] ; z = R(1 - cos φ) ;
  persp = P / (P + z) ; sl = |φ| / pas ; scale = persp·(1 + (fs - 1)·clamp(1 - sl, 0, 1)) ;
  x = cx + R·sin φ·persp ; pieds = horizon + (sol - horizon)·persp, bottom = H - pieds ;
  blur = sl ≤ 1 ? 1.8·sl : min(1.8 + (sl - 1)·2, 6.5) ; opacité = clamp((cos φ + .55)/.3, 0, 1) ;
  au repos et sl < .02 : opacité 0 (le héros identique prend la place) ; z-index = round(scale·1000).
- Ressort : dt = min(.034, Δt/1000), 3 sous-pas : `acc = -K(cur - target) - C·vel ; vel += acc·h ; cur += vel·h`.
  Au repos si |cur - target| ≤ .0005 et |vel| ≤ .0005 → snap.

## Ligne diagonale (phone)
- ax .3, ay 22, sx .32, sy 22, sr .76, ex .55, d 4 ; unité = max(90, W·.32·1.6).
- Chaque corps a son ressort ; `goal = wrapN(a - target)` (rang 0..N-1). Un « voyage » commence quand
  le goal saute de plus de N/2 (le corps passe de l'avant à l'arrière). Cible suiveuse
  `g += (goal - g)(1 - e^(-dt/τ))`, τ = .016 en glisser, .1 en voyage, sinon .03 + .04·min(goal, 4)
  (les corps du fond suivent plus tard : marche décalée). x suit g en ressort K 95 / C 19.49.
- Pose de sortie (e ≥ 0) : x = W(ax - ex·e), bottom = ay - 22e, scale = 1 + .14e, opacité max(0, 1 - 1.05e),
  blur 4·min(e,1) : le visuel sort par la gauche en grandissant, vers la caméra.
- Pose en ligne : x = W(ax + sx·k), bottom = ay + sy·k, scale = sr^k ; opacité 1 - .13k pour k ≤ 3,
  sinon max(0, .61(4 - k)) ; blur min(.9k, 3.2) ; z = 1000 - round(10k).

## Passation héros ↔ corps
- Le héros actif (même image, à l'ancre, scale(fs)) n'est visible qu'au repos (`rw--still`), au
  moment exact où le corps avant passe à opacité 0 : l'échange est invisible. Tout mouvement le cache.

## Reflet de lumière à chaque changement
- Bande (top/bottom -20 %, largeur 42 %) en dégradé blanc .25 / .55 / .25, mix-blend-mode soft-light,
  au-dessus des visuels ; animation 1,5 s cubic-bezier(.65,0,.35,1) de translateX(-130%) skewX(-12deg)
  à translateX(330%), opacité 0 → 1 à 18 % → 0.

## Boucle
- rAF seulement si la section est visible (IntersectionObserver) et l'onglet actif ; s'arrête quand
  tout est au repos et rien n'est glissé ; relancée par visibilité, resize, changement, glisser.

## Navigation
- next = moveTo(round(target) + 1) ; prev = -1 ; go(i) prend le plus court chemin (d = (i - index) mod n,
  si d > n/2 alors d -= n) ; moveTo(T) : target = T, index = T mod n. Boucle infinie dans les deux sens.
- Glisser : devient un glisser si |dx| > 8 et |dx| > 1.2|dy| (sinon, si |dy| > 10, on laisse le scroll
  vertical) ; target = t - dx/unité. Relâché : vitesse sur les 6 derniers points. Phone : un geste =
  un pas (|dx| > 30 ou |vx| > .3). Bureau : élan i = round(target - vx·160/unité), au moins un pas si
  |vx| > .3, borné à ±2. Clics ignorés 60 ms après un glisser.
- Pavé tactile horizontal : accumuler deltaX, au-delà de 45 → next/prev, verrou 520 ms.
- Clavier : flèches gauche/droite sur la scène focalisée. Échap ferme la visionneuse ou la feuille.
- Clic sur un corps du fond : l'amène devant ; clic sur l'avant : ouvre la visionneuse.

## Lecture auto et repères 01–06
- 5 s par visuel. Repères : une barre par visuel (2px, fond 14 % du texte), le courant s'élargit
  (flex 0 0 190px, transition flex-basis .8 s cubic-bezier(.2,1.25,.3,1)) et affiche son nom
  (apparition : letter-spacing .34em → normal, 1,1 s). En lecture : la barre courante se remplit en
  `rw-fill 5s linear` ; passées : pleines à .35 ; futures : vides. Bouton lecture/pause (aria-pressed).
- Le minuteur n'avance que si visible, onglet actif, pas de glisser, pas de survol du panneau, pas
  de visionneuse ouverte, et pas d'« engagement » (clic dans le panneau, choix de taille, pin,
  visionneuse) qui arrête la lecture auto pour de bon. Chaque changement relance 5 s pleines.
- Phone : contrôles masqués, une ligne de progression `scaleX(index+1 / n)` sous la scène.

## Curseur « Glisser / Voir » (souris fine uniquement)
- Anneau 84px centré sur le pointeur, inertie lerp .18, fond clair translucide flouté, bordure 28 %.
  États : posé (scale 1, « Glisser »), sur le héros (« Voir »), sur un pin ou un corps (réduit à
  scale .2 et plein accent : un point), en glisser (scale .74, plein accent, lettres qui s'écartent
  à .42em). Caché hors scène. cursor: none sur la scène seulement.

## Visionneuse « Voir le look » (FLIP)
- Clone du héros dans un calque qui couvre la colonne gauche ; titre « Look 0N » + nom, bouton
  fermer rond qui tourne de 90° au survol, indication en bas.
- Hauteur h = max(160, min(hauteurScène, largeurScène / .5625)).
- FLIP : a = rect du visuel dans la scène, b = rect dans la visionneuse ; origine 0 100 % ;
  `translate3d(a.left - b.left, a.bottom - b.bottom, 0) scale(a.height / b.height)` sans transition,
  reflow, puis transform retiré : le visuel grandit depuis sa place en .95 s. Fermeture : inverse.
- Pins dans la visionneuse : pastille 24px blanche floutée, numéro ; double onde (2,6 s, la seconde
  décalée de 1,3 s) ; apparition en ressort décalée (pi·110 ms + .6 s) ; info-bulle verre au survol /
  focus / clic. Un pin est lié à la ligne n du panneau : survol d'une ligne ↔ pin `is-hot`, clic sur
  un pin fait défiler jusqu'à la ligne.

## Panneau de produits
- Ligne : grille `vignette 92px | texte | 44px`, filets ; soulignement accent qui se déroule au
  survol ; vignette au ratio 4/5 qui zoome à 1.07 ; pastille numéro qui passe en accent et grossit.
- Bouton « + » 44px : ouvre le choix de taille (pilules radio, min 44 x 40, cochée = pleine), le + tourne
  de 45° (devient ×). « Ajouter » : état chargement (spinner + reflet sur la vignette), puis coche
  qui se dessine (dasharray 24) avec une onde ; le choix se referme.
- Pied : « Compléter le look », prix barré et prix groupé, bouton pleine largeur ; ajoute tous les
  articles dont la taille a été **choisie ou confirmée** (jamais devinée) ; sinon ouvre les choix
  manquants et écrit « Choisissez une taille pour : … ». Complet : le bouton passe en accent avec une
  onde lumineuse et « Le look complet est dans votre sélection ».
- Entrée des lignes à chaque changement de look : montée + flou (1,1 s, décalage 85 ms), rideau
  sur la vignette (clip-path), vignette qui part de scale(1.22) désaturée.
- Phone : le choix de taille devient une feuille qui monte du bas (déplacée dans `body` pour échapper
  aux transforms), voile, poignée, une seule ouverte à la fois.

## Sélection locale (« panier » sans paiement)
- localStorage `[{id, quantite}]` borné (quantité 1..20, 50 entrées), toutes les lectures en try/catch.
- Compteur dans l'en-tête, message bref en bas d'écran (2,5 s), boîte de dialogue `<dialog>` avec la
  liste, retrait, sous-total indicatif, export en fichier texte. Aucun paiement.

## Repérage des pieds
- L'image 640 est dessinée dans un canvas de 48px de large ; on cherche depuis le bas la dernière ligne
  avec un pixel d'alpha > 40 ; `--rw-foot = clamp((h - 1 - ligne)/h, 0, .4)` décale l'image vers le bas
  pour poser les pieds sur la ligne du sol. crossOrigin anonymous et try/catch (canvas teinté → 0).

## Mouvement réduit
- Pas de lecture auto, pas de ressorts (sauts directs), pas de reflet, pas de FLIP, curseur sans
  inertie, défilements instantanés, toutes les entrées et ondes coupées.
