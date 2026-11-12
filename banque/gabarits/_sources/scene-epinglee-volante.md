# Source A : histoire épinglée « vol vers une île flottante » (mécaniques extraites)

Fiche technique tirée d'un prompt de recréation fourni par Hugo (page d'une société fictive de
mesure environnementale). On n'en garde que les **mécaniques et leurs valeurs** ; marques, textes
et URL d'images ou de vidéos externes sont volontairement absents : la banque utilise les photos du
projet (« Mes photos ») et les visuels de `socle/photos/`.

## Structure
- Une section `#story` de **640vh**, avec une scène sticky (top 0, 100vh, overflow hidden).
- Empilement dans la scène : boîte caméra (canvas vidéo + image plate haute définition + brume
  radiale qui dérive), vidéo cachée, banc de brouillard, calque titre, découpe avant (même cadre
  que la caméra, masque horizontal qui ne garde que l'objet central), sprites flottants, calques
  HUD / vision / comptes / station, barre de progression (120 x 2 px, scaleX(progress)).
- Chaque calque : absolute inset 0, pointer-events none, enfants pointer-events auto.
- Boîte caméra : inset `-9% -3% -3%` (déborde en haut de 9 %), will-change transform.
- Brume : inset -10 %, deux radial-gradients blancs (.55 et .4), animation drift 18 s alternée vers
  translate3d(4%,-2%,0).

## Contrôleur par image (une seule boucle rAF)
- `seg(p,a,b) = clamp((p-a)/(b-a))` ; `ease` = cubique in-out (`t<.5 ? 4t³ : 1-(-2t+2)³/2`).
- Progression brute `p = clamp(-rect.top / (story.offsetHeight - innerHeight))`.
- Lissage `sp += (p-sp)*(1-.86^(dt/16.7))`, dt plafonné à 64 ms, snap si |p-sp| < .0002.
- Pointeur : `mx,my` = position / viewport - .5 ; `sx,sy` suivent à 6 % par image.
- Calques à 0 → visibility hidden.

## Vidéo pilotée par le scroll (cache d'images)
- Une vidéo à peu d'images clés ne se « seek » pas en direct : on la joue une fois au chargement
  et on met chaque image en cache (JPEG blob), puis le canvas dessine l'image en cache voulue.
- FPS = 24 ; au `loadeddata` : `NF = max(2, round(duration*24))`, canvas de capture 1600 x 900.
- Image 0 d'abord : dessinée tout de suite, `toBlob` JPEG .9 → frames[0] (la passation en dépend).
- Avec `requestVideoFrameCallback` : `i = min(NF-1, round(mediaTime*24))`, si i>0 et pas en cache,
  capture JPEG .86 ; si i est l'image voulue, dessiner. Re-souscrire jusqu'à la fin ; `play()`.
- Repli sans rVFC : pas à pas `currentTime = min(i/24, duration-.01)`, capture à chaque `seeked`.
- Canvas : clientWidth x clientHeight x min(DPR, 1.5), recalculé au resize.
- drawWant() : si pas occupé, image en cache la plus proche de `want` (recherche ±k), si différente
  de celle affichée : `createImageBitmap(blob)`, dessin en cover centré (`max(cw/bw, ch/bh)`),
  fermer le bitmap, recommencer si la cible a changé.
- Pilotage : `vp = ease(seg(sp,.05,.70))`, `want = round(vp*(NF-1))`.
- Caméra (.cam et découpe avant) : `translate3d(-sx*18px, -sy*12 + (1-vp)*innerHeight*.06 px, 0) scale(1+.02*(1-vp))`.
- Passation sans saut : `ho = shown<0 ? 0 : (shown===0 ? seg(sp,.06,.105) : 1)` ; l'image plate HD et la
  découpe avant prennent l'opacité `1-ho`. Comme la courbe garde la vidéo sur l'image 0 jusqu'à
  sp ≈ .115, les couches HD se fondent dans l'image 0 identique pendant que le titre se floute.

## Titre du hero
- Ligne masquée : wrapper overflow hidden, padding-bottom .06em, nowrap ; span intérieur part de
  translateY(105%) → none en 1,1 s cubic-bezier(.2,.8,.2,1).
- `h = seg(sp,.02,.1)` : bloc titre `translate3d(-sx*10px, -h*80 - sy*6 px, 0) scale(1+h*.12)`, blur h*14px,
  opacité 1-h. HUD : `translate3d(sx*26px, sy*18 - h*40 px, 0)`, opacité `1-seg(sp,.02,.08)`.
  Légende et indice de scroll : opacité `1-seg(sp,.01,.05)`.
- Placement « le décor passe devant le bas des lettres » : la découpe avant (objet détouré, même
  cadrage que l'image plate) est au-dessus du titre ; la position verticale du titre est calculée
  pour que le haut de l'objet découpé coupe la moitié basse des lettres.

## Sprites flottants
- `.rock` absolute overflow hidden, `.bob` intérieur ; recadrage dans une planche de sprites :
  img absolute, max-width none, width `sheetW/w*100%`, left `-x/w*100%`, top `-y/h*100%`.
- Flottement : `.bob` 7 s ease-in-out infinite alternate, translateY(-1.2%) rotate(-1.2deg) →
  translateY(1.6%) rotate(1.4deg) ; durées et délais variés par objet.
- Passage devant la caméra : `fp = seg(sp,.02,.2)`, `fe = fp²`,
  `translate3d(x*fp*70 + sx*-24*d vw, y*fp*60 + sy*-16*d vh, 0) scale(1+fe*1.6*d)`, `blur(fe*5*d px)`,
  caché quand fp = 1. (x, y = direction de fuite, d = profondeur.)

## Banc de brouillard
- Boîte absolute left -8vw, top -6vh, 56vw x 60vh ; masque
  `radial-gradient(ellipse 52% 48% at 46% 46%, #000 44%, rgba(0,0,0,.7) 64%, transparent 100%)`.
- f0 : radial-gradient de gris échantillonnés dans le ciel, blur 10px.
- f1 : inset -20 %, bruit SVG feTurbulence fractalNoise (baseFrequency 0.006 0.014, 3 octaves),
  feColorMatrix vers gris, alpha 1.4R-.7 ; opacité .55, blur 14px ; anim 26 s alternée vers
  translate3d(6%,3%,0) scale(1.08).
- f2 : bruit (0.004 0.009, 4 octaves), gris clair, alpha 1.6R-.55 ; opacité .9, blur 8px ; anim 19 s
  vers translate3d(-7%,-2%,0) scale(1.12).
- `fg = ease(seg(sp,.38,.47))` : opacité, et `translate3d((fg-1)*18 + sx*-10 vw, sy*-6 px, 0)` (entre par la gauche).

## Phrase qui sort du flou mot par mot
- Chaque mot en inline-block. `vIn = seg(sp,.16,.27)`, `vOut = seg(sp,.34,.42)`.
- Mot i : `k = clamp(vIn*1.6 - i*.08)` ; transform `translate3d(0, (1-k)*30 - vOut*60 px, 0)` ;
  blur `(1-k)*12 + vOut*14 px` ; opacité `k*(1-vOut)`. Éléments voisins : opacité `clamp(vIn*2-.6)*(1-vOut)`, montée `-vOut*50px`.

## Paragraphe qui s'écrit + points chauds
- Mots : `aIn = seg(sp,.45,.55)`, `aOut = seg(sp,.63,.68)` ; mot i `k = clamp(aIn*2.2 - i/count*1.2)` :
  opacité `(.15+.85k)*(1-aOut)`, blur `(1-k)*6 + aOut*10 px`. Halo `text-shadow 0 0 24px` clair pour lire sur image.
- Points chauds (positions en % de la scène) : point 22 px plein accent avec un « + » au centre,
  onde box-shadow toutes les 2,4 s (0 → 14px transparent à 70 %) ; étiquette pilule (mono 10.5px,
  .14em, majuscules, padding 6px 9px, radius 4px, fond clair .72) ; valeur dans un `em` caché
  (max-height 0 → 20px en .45 s au survol ou `.on`) ; clic = bascule `.on`, un seul à la fois ; survol
  du point = scale 1.15. Apparition : point i `k = seg(sp, .49+i*.02, .53+i*.02)`,
  `translate3d(sx*-30px, sy*-20px, 0) scale(k*(1-aOut))`.

## Carte indicateur + liste
- Titre : `sIn = seg(sp,.72,.82)` → opacité, montée `(1-sIn)*30px`, blur `(1-sIn)*8px`.
- Carte : `cIn = ease(seg(sp,.74,.86))` → opacité, `translate3d(sx*-14px, (1-cIn)*60 + sy*-10 px, 0) rotateY(sx*8deg) rotateX(-sy*8deg)`.
  Contenu : titre, note, grand nombre qui compte `round(24*seg(sp,.76,.9))`, étiquette d'écart, petit
  graphique SVG (polyline 220 x 70) dont le dashoffset va de la longueur à 0 sur `seg(sp,.77,.92)`, pied « T1 · T2 · T3 · T4 ».
- Liste de 5 lignes (grille `30px 1fr 16px`, index / libellé / flèche) : ligne i
  `k = ease(seg(sp,.76+i*.025,.82+i*.025))` → opacité k, `translateX((1-k)*40px)`. Survol ou `.on` :
  couleur accent, padding-left +6px, flèche +4px (.3 s).

## Panneau qui recouvre la fin de la scène
- Section suivante : position relative, z-index 5, **margin-top -30vh**, coins supérieurs arrondis
  22px, ombre `0 -30px 60px` douce : elle glisse par-dessus la scène épinglée.
- Trois cartes image (440px, radius 12px) : image qui zoome à 1.07 au survol (1,2 s
  cubic-bezier(.2,.8,.2,1)), voile dégradé haut et bas, rond accent avec flèche qui tourne -45° au
  survol, paragraphe caché (max-height 0 → 80px en .6 s) ; inclinaison `perspective(1000px) rotateY(x*6deg) rotateX(-y*6deg)`.
- Quatre statistiques : comptent de 0 en 1,6 s (cubique in-out) la première fois que le haut du
  panneau passe 60 % de la hauteur de l'écran ; séparateur de milliers, décimales au besoin.

## Responsive (≤ 820px)
- Titre qui passe à la ligne (repli CSS : top 12.5vh, `clamp(44px,6vw,96px)`), sprites plus larges,
  carte et liste en bas d'écran, panneau en une colonne, stats en deux colonnes.
