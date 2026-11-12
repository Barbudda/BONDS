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
BONDS). `categorie` vaut `tokens`, `motion`, `composants`, `fonds` ou `media`.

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
