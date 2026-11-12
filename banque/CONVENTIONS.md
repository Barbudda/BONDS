# Conventions de la banque

> La banque est la réserve de **design, motion et fonds** dans laquelle les sites piochent.
> Chaque pièce se copie dans un projet en quelques minutes et se règle sans lire son code.
> Ce document est le contrat : une pièce qui ne le respecte pas est refusée par `npm run banque`.

## Où va quoi

| Dossier | Contenu |
|---|---|
| `tokens/` | Thèmes complets (couleurs, polices, échelles, rayons, ombres, courbes, durées) qui respectent le contrat de variables ci-dessous |
| `motion/` | Animations et micro-interactions : scroll, texte, survol, curseur, transitions, chargement |
| `composants/` | Sections et blocs d'interface prêts à poser : heros, navigation, pied de page, galerie, FAQ, formulaire… |
| `fonds/` | Fonds procéduraux : shaders WebGL, grain SVG, canvas génératif, motifs. Aucun fichier image requis |
| `gabarits/` | Pages complètes **assemblées uniquement avec des pièces de la banque** : elles montrent comment combiner, et chaque bout se reprend seul |
| `media/` | Recettes de génération (prompts Higgsfield) et médias générés rangés par pack |
| `socle/` | Uniquement le cadre des démos (`demo.css`). Jamais requis par une pièce |

## Une pièce = un dossier

```
<categorie>/<slug>/
  demo.html        démonstration autonome, s'ouvre en double-clic (file://)
  <slug>.css       le code à copier (si la pièce a du CSS)
  <slug>.js        le code à copier (si la pièce a du JS)
  README.md        mode d'emploi en français
  meta.json        fiche lue par scripts/banque.mjs
```

- `slug` en kebab-case français sans accent : `reveal-au-scroll`, `bouton-magnetique`.
- Le snippet (`.css` / `.js`) est **autonome** : il ne dépend ni de `socle/`, ni d'une autre pièce,
  ni d'un thème. Il lit les variables du contrat avec une valeur de repli :
  `color: var(--c-accent, #b5532c);`.
- `demo.html` peut charger `../../socle/demo.css` pour son cadre, et un thème de `tokens/` pour
  montrer la pièce habillée. Il charge le snippet par chemin relatif (`./<slug>.css`).

## Règles techniques

1. **Zéro dépendance par défaut.** HTML, CSS, JS vanilla. Si une lib est vraiment nécessaire, CDN
   épinglé à une version exacte (`https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js`) et
   la raison écrite dans le README.
2. **Doit marcher en `file://`.** Donc : scripts classiques (`<script src defer>`), pas
   `type="module"`, pas de `fetch()` de fichiers locaux, shaders en chaînes dans le JS.
3. **API JS commune.** Chaque `.js` est enveloppé dans une IIFE, s'enregistre dans
   `window.BQ.<nom>` (nom court en camelCase, ex. `BQ.reveal`, `BQ.magnetique`) avec
   `init(racine = document, options = {})` qui renvoie `{ destroy() }`, et s'auto-initialise au
   `DOMContentLoaded` sur son attribut court `data-bq-<nom>` (ex. `data-bq-reveal`). Le nom est
   écrit dans `meta.json.api`. Les options se règlent aussi par attributs `data-bq-*` sur l'élément.
   `destroy()` retire écouteurs, observers et `requestAnimationFrame` (indispensable en SPA).
4. **Préfixe.** Classes `bq-<slug>` et `bq-<slug>__element` (BEM léger), attributs `data-bq-*`,
   variables locales `--bq-<slug>-<réglage>`. Rien de global hors `window.BQ`.
5. **`prefers-reduced-motion: reduce`** : obligatoire. Repli statique lisible (état final affiché,
   pas d'élément invisible), écrit dans le README et dans `meta.json.reduced_motion`.
6. **Performance.** N'animer que `transform`, `opacity`, `clip-path`, `filter` léger. Pas de
   layout dans une boucle rAF. Observer (IntersectionObserver) plutôt qu'écouter `scroll`. Les
   boucles rAF s'arrêtent hors écran et quand l'onglet est caché.
7. **Accessibilité.** Focus visible, contenu lisible sans JS (amélioration progressive : sans JS
   la pièce montre son état final), `aria-hidden` sur les doublons décoratifs (marquee, texte
   découpé), contraste AA sur tout texte.
8. **Durées et courbes.** UI 150 à 400 ms, entrées de section 500 à 900 ms. Jamais `ease-in-out`
   par réflexe : utiliser les courbes du contrat (`--ease-sortie` etc.).

## Contrat de variables (thèmes et pièces parlent la même langue)

Un thème de `tokens/` définit **toutes** ces variables sur `:root`. Une pièce n'en lit que
celles dont elle a besoin, toujours avec repli.

```css
/* Couleurs */
--c-fond          /* fond de page (jamais #fff pur) */
--c-surface       /* carte, panneau, champ */
--c-surface-2     /* surface en relief ou survol */
--c-texte         /* texte principal */
--c-texte-doux    /* texte secondaire, légendes (AA garanti sur --c-fond) */
--c-trait         /* bordures, séparateurs */
--c-accent        /* l'unique accent */
--c-accent-texte  /* texte posé sur --c-accent */
--c-accent-doux   /* accent à faible intensité (fond de badge, surlignage) */
--c-focus         /* anneau de focus */

/* Typographie */
--f-titre  --f-texte  --f-mono
--t-xs --t-s --t-m --t-l --t-xl --t-2xl --t-3xl --t-hero   /* clamp() fluides */
--lh-serre  --lh-texte                                       /* interlignages */
--ls-titre                                                   /* approche des titres */

/* Espace et forme */
--e-1 … --e-9        /* échelle d'espacement (4px → 160px environ) */
--r-s  --r-m  --r-l  /* rayons */
--ombre-s  --ombre-m /* ombres discrètes */
--largeur-max  --gouttiere

/* Mouvement */
--ease-sortie        /* décélération franche, entrées */
--ease-entree        /* accélération, sorties */
--ease-entree-sortie /* déplacements d'un point à un autre */
--ease-ressort       /* linear() à rebond léger */
--d-rapide --d-moyen --d-lent --d-tres-lent   /* ≈ 160 / 280 / 520 / 900 ms */
```

## Composer : prendre des bouts de plusieurs pièces

Un site se fait en combinant des pièces : le hero d'un gabarit, la scène épinglée d'un autre, les
points chauds d'un troisième. Les pièces sont écrites pour cohabiter et se piloter entre elles.

1. **Cohabiter.** Une pièce ne touche qu'à sa racine et à ses enfants : aucun style sur `html`,
   `body` ou une balise nue, aucune variable globale hors `window.BQ`, aucune hypothèse d'être seule
   sur la page. Plusieurs instances par page fonctionnent. Les empilements se règlent par
   `--bq-<nom>-z`, jamais par un z-index énorme codé en dur.
2. **Se laisser piloter.** Une pièce dont l'animation dépend d'une progression (scroll, temps,
   lecture) l'expose : son instance renvoie `{ destroy, progres(p) }` avec `p` entre 0 et 1, et
   l'option `pilote: "externe"` (ou l'attribut `data-bq-pilote="externe"`) coupe son propre
   déclencheur (IntersectionObserver, écouteur de scroll, minuteur). Un parent, ou le code du site,
   appelle alors `progres(p)` à chaque image. Sans pilote externe, la pièce marche seule comme avant.
   Chaque élément racine d'une pièce pilotable porte son pilote dans la propriété
   `el.bqPilote = { progres(p) }` : c'est ainsi que la scène (ou le code du site) le retrouve sans
   connaître la pièce.
3. **L'horloge commune : `motion/scene-epinglee`.** Une section épinglée produit une progression
   lissée `p` et la position lissée du pointeur. Chaque enfant marqué `data-bq-scene="0.16 0.27"`
   (entrée) et éventuellement `data-bq-scene-sortie="0.34 0.42"` reçoit `--bq-k` (entrée, 0 à 1),
   `--bq-sortie` (0 à 1), `--bq-sx` / `--bq-sy` (pointeur, -0,5 à 0,5) : le CSS de la page s'en sert
   directement. Un enfant qui est une pièce pilotable (`data-bq-scene-piece`) voit son
   `progres(k)` appelé. La scène émet `bq:scene` sur sa racine (`detail: { p, sx, sy }`).
4. **Se parler par évènements.** Les pièces ne s'appellent jamais entre elles par leurs entrailles.
   Évènements communs : `bq:photos` (photos remplacées), `bq:scene` (progression),
   `bq:<nom>:<action>` pour le reste (`bq:panier:ajout`, `bq:anneau:change`). Une coopération
   facultative passe par la détection de `window.BQ.<autre>`, avec un repli quand elle est absente.
5. **Gabarits.** Un gabarit (`gabarits/<slug>/`) est une page complète qui charge les pièces de la
   banque par chemin relatif (`../../motion/<x>/<x>.js`) au lieu de les recopier, plus un
   `gabarit.css` / `gabarit.js` qui ne contient que la mise en page et la colle. Son `meta.json`
   liste les pièces dans `assemble` ; `npm run banque` vérifie qu'elles existent et que chaque
   fichier lié est présent. Son README dit, bout par bout, quelle pièce fait quoi et comment la
   reprendre seule.
6. **Emporter des bouts dans un projet.** `npm run banque-composer -- --pieces <id,id> --vers <dossier>`
   copie les fichiers des pièces choisies (ou de tout un gabarit) dans le projet et écrit un
   `BANQUE.md` avec le balisage de chacune.

## Contrat photo (toute pièce qui montre un visuel)

Les sites d'Hugo sont faits avec les photos de ses clients. Une pièce qui affiche un visuel
(hero, galerie, carte, aperçu, traînée, dévoilement, parallaxe…) doit donc **marcher d'abord avec
de vraies photos**, et pas seulement avec une illustration de démo.

1. **Le visuel est un vrai élément média** : `<img>`, `<picture>` ou `<video>` dans le balisage, jamais
   un `background-image` posé en CSS ni un `<div>` peint. Le balisage du README est celui qu'on
   colle avec les photos du projet :
   ```html
   <img src="photo-1280.jpg"
        srcset="photo-640.jpg 640w, photo-1280.jpg 1280w, photo-1920.jpg 1920w"
        sizes="(min-width: 900px) 50vw, 100vw"
        width="1920" height="1280" alt="Ce que la photo montre, pour ce site"
        loading="lazy" decoding="async">
   ```
   `<picture>` avec `<source type="image/avif">` et `media` (recadrage mobile) doit marcher aussi :
   la pièce cible l'`<img>` intérieur, jamais le `<picture>` lui-même pour le style de cadrage.
2. **Cadrage** : l'image remplit son cadre en `object-fit: cover`. Le point d'intérêt se règle par
   `data-bq-point="30% 60%"` sur l'image ou son cadre (lu par `BQ.photo`, ou repris par la pièce en
   `object-position`), avec repli `50% 50%`. Le cadre réserve son ratio (`aspect-ratio`, réglable par
   `--bq-<nom>-ratio`) : aucun saut de mise en page au chargement.
3. **Pendant le chargement** : le cadre montre `--bq-photo-teinte` (repli `--c-surface-2`), l'image
   apparaît en fondu court une fois décodée. Une image qui échoue laisse la teinte, jamais une icône
   cassée ni un texte alternatif qui déborde.
4. **Texte posé sur une photo** : toujours un voile (scrim) réglable (`--bq-<nom>-voile`), calculé
   pour tenir 4,5:1 sur une photo claire. `BQ.photo` sait mesurer la luminance de la zone sous le
   texte et poser `data-bq-ton="clair|sombre"` : la pièce s'en sert pour inverser texte et voile.
5. **Légende et crédit** : `<figure>` + `<figcaption>` quand la photo a un auteur ou une source.
   Le crédit est prévu dans le style de la pièce (règle d'image de `docs/PAS-IA.md`).
6. **Vidéo** : `<video muted loop playsinline preload="metadata" poster="…">`, lecture coupée en
   mouvement réduit et hors écran, bouton pause visible si elle dure plus de 5 s.
7. **Démo** : chaque emplacement de photo d'une démo porte `data-demo-photo="paysage|portrait|carre|detail"`
   et pointe vers un visuel de remplacement de `socle/photos/`. Le bouton « Mes photos » de la barre
   (ou de la galerie) y injecte les photos choisies par l'utilisateur ; la pièce doit le supporter
   (écouter l'évènement `load` des images, ou `bq:photos` émis sur `document`, pour remesurer).

## Direction : ce qu'une pièce de la banque ne fait jamais

Repris de `docs/PAS-IA.md` (les signaux « vibecodés ») : une pièce de la banque doit pouvoir
partir en production sans trahir l'IA.

- Pas d'Inter, Geist, Space Grotesk, Roboto, Arial par défaut. Pas de violet-noir, néon, pastels
  Tailwind, blanc pur, dégradé arc-en-ciel, texte en dégradé.
- Pas de verre dépoli, orbes floues, trame de points, fausse fenêtre de terminal, bento par
  réflexe, trois cartes en rang, `hover:scale` partout, flèche qui bouge sur tout.
- Pas d'emoji, pas de tiret cadratin dans le texte visible, pas de Lorem Ipsum.
- Texte de démo **plausible et spécifique** (un atelier de shape, une maison de thé, un
  carrossier), mais **aucun faux témoignage nominatif, aucun chiffre inventé présenté comme réel**.
  Un témoignage de démo est signé « Prénom, métier » générique et le README le dit.
- Icônes : SVG inline dessinées pour la pièce (trait 1.5, extrémités rondes) ou aucune.

## meta.json

```json
{
  "id": "motion/reveal-au-scroll",
  "titre": "Révélation au scroll",
  "categorie": "motion",
  "resume": "Fait entrer les éléments quand ils arrivent à l'écran, en décalé, sans écouter le scroll.",
  "tags": ["scroll", "entrée", "stagger", "intersection-observer"],
  "fichiers": ["reveal-au-scroll.css", "reveal-au-scroll.js"],
  "dependances": [],
  "reglages": [
    { "nom": "data-bq-reveal=\"monte|fondu|masque\"", "defaut": "monte", "effet": "type d'entrée" },
    { "nom": "--bq-reveal-decalage", "defaut": "70ms", "effet": "écart entre deux enfants" }
  ],
  "reduced_motion": "Éléments visibles d'emblée, aucune transition.",
  "poids": "1,2 ko CSS + 1,1 ko JS",
  "compatibilite": "Navigateurs evergreen ; sans JS le contenu reste visible.",
  "source": "original",
  "licence": "usage libre dans les projets d'Hugo",
  "statut": "non-testé",
  "cree": "2026-11-12"
}
```

`statut` passe à `vérifié` quand la pièce a tourné dans un vrai site (même règle que le reste de
BONDS). `categorie` vaut `tokens`, `motion`, `composants`, `fonds`, `gabarits` ou `media`. Un gabarit ajoute
`"assemble": ["motion/scene-epinglee", "composants/photo", …]`.

## README.md d'une pièce

Sections, dans cet ordre, en français : **Ce que ça fait** (2 phrases), **Quand s'en servir /
quand l'éviter**, **Intégration** (balisage HTML minimal + liens CSS/JS à copier), **Réglages**
(tableau : variable ou attribut, défaut, effet), **Variantes** (classes ou attributs prêts),
**Accessibilité et mouvement réduit**, **Performance**, **Avec React / Next.js** (un `useEffect`
qui appelle `BQ.x.init(ref.current)` et renvoie `destroy`).

## Ajouter une pièce

1. Copier `motion/reveal-au-scroll/` comme gabarit, renommer.
2. Écrire, ouvrir `demo.html` en double-clic, tester avec « réduire les animations » activé.
3. `npm run banque` (valide les fiches et régénère `registre.js`), puis ouvrir `banque/index.html`.
