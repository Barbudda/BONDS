<!-- bonds:start -->
# CLAUDE.md — {{PROJECT_NAME}}

> Équipé par BONDS le {{DATE}} — loadout `{{LOADOUT}}` (application premium immersive).
> **Ne pas éditer entre les balises `bonds:start` / `bonds:end`** : ce bloc est régénéré par
> `/bonds update`. Écrire les règles propres au projet au-dessus ou en dessous du bloc.
> Ce qui est installé ici (source, hash, date) est tracé dans `bonds-lock.json`.

## Ambition

Une app qu'on prend pour le produit d'une marque, pas pour une maquette : **premium, minimale,
mobile-first, immersive**. Chaque écran a un point focal, une matière, un rythme. Aucun écran ne doit
ressembler à un tableau de bord de starter. **Jamais un rendu standard si une amélioration ambitieuse
est possible** : quand deux solutions tiennent, prends la moins attendue mais défendable, justifie-la
en une phrase, exécute. L'immersion se gagne par la lumière, la typographie, la vidéo et le mouvement
maîtrisé, pas par des effets empilés.

## Passation entre sessions : le vault Obsidian

Économie de tokens : `/clear` entre deux gros chantiers ; la mémoire passe par le vault, pas par
l'historique. Dossier du projet : `{{VAULT}}`.

- **En ouvrant une session (ou après un /clear)** : lis la note « État & Roadmap » (la passation),
  puis l'Index ; « Architecture » et « Build, run & pièges » seulement si la tâche y touche.
- **Fin d'un gros chantier** : dis « c'est fini » et la prochaine tâche, mets à jour « État &
  Roadmap » (état, non commité, prochaine tâche), ajoute 5 lignes au plus dans « Journal des
  sessions », puis Hugo fait `/clear`. Au-delà de ~250k de contexte : même passation, nouvelle session.
- Une architecture ou un piège qui change se note dans sa note ; aucune autre note n'est touchée.
  Format : `_Charte des notes.md` du vault (frontmatter complet, `maj` du jour).
- Le vault dit où **toi** tu en es ; `.claude/a-faire.md` reçoit ce qui arrive de l'extérieur.
  Dossier ou note manquante : `node "{{BONDS}}/scripts/vault.mjs" "<dossier du projet>"`.

## Boîte aux lettres : `.claude/a-faire.md`

**En début de session, lis `.claude/a-faire.md` s'il existe.** BONDS et Maillon y déposent ce
qui arrive hors session : la mission qu'Hugo a choisie dans la galaxie, les alertes de surveillance
du site en ligne, le journal de la semaine. Traite d'abord la section « À faire » (dans l'ordre,
en disant à Hugo ce que tu reprends), puis déplace chaque entrée traitée sous « Fait » avec la date.
N'efface rien d'autre. Une entrée qui demande une action irréversible attend toujours son accord.

## Règles d'or (à appliquer systématiquement)

1. **Docs fraîches d'abord** : avant de coder contre une API ou une lib externe (Next, motion,
   GSAP, R3F…), consulte **context7** — la mémoire d'entraînement peut être périmée.
2. **Comprendre avant de modifier** : `git status` / `git diff` (MCP git) avant toute modification.
3. **Mémoire des décisions** : décisions importantes via **memory** ; structurantes → ADR dans
   `docs/adr/`. La direction artistique et le modèle de données sont des décisions structurantes.
4. **Vérifier l'UI** : après un changement d'interface, capture (playwright-cli) mobile d'abord,
   puis tablette et desktop, et regarde-les vraiment. Jamais de « ça devrait marcher ».
5. **Raisonnement structuré** : tâche complexe → **sequential-thinking** avant d'agir.
6. **Agents pour le complexe** : `creative-director` pour la direction, `interaction-designer`
   pour les parcours et micro-interactions, `motion-designer` pour la chorégraphie, `visual-qa`
   avant de déclarer fini, `design-craft-expert` sur chaque composant.
7. **Plan bref puis exécution** : grosse modif → plan court, validation, puis exécution.
8. **Tester puis documenter** : typecheck + tests, captures, puis mise à jour de la doc.
9. **Autonomie sur le réversible** : avance seul quand l'action est réversible.

## Garde-fous (demander validation avant)

- `rm -rf`, `git reset --hard`, `git clean -fd`, suppression de fichiers importants.
- `git push`, merge de PR, mise en production.
- Tout **achat, paiement, inscription, action juridique** (polices payantes, vidéos ou images sous licence).
- Publication d'un **secret** : les clés vivent dans `.env` (git-ignoré), jamais ailleurs.
- Toute action **irréversible** → confirmer d'abord.

## Méthode machine

- **Lis un fichier avant de l'écraser** : relis-le d'abord, puis édite au plus juste.
- Style de sortie **« Concise »** conseillé (`/config` → Output style) : résultats d'abord, sans narration.
- **Pas de script inline tordu** : dès qu'un `node -e` ou un `python -c` passé au shell contient
  parenthèses, accolades, `$` ou guillemets imbriqués, l'écrire dans un fichier temporaire et
  l'exécuter par son chemin. Un one-liner qui casse fait lire `)` et `>` comme des redirections et
  **crée des fichiers parasites** que personne ne remarque ; un `git status` après coup les montre.
- **Petits lots séquentiels** : les rafales d'appels parallèles se télescopent sur cette machine.
- **Windows 11 + OneDrive** : pas de dépendance native, pas de symlink, chemins entre guillemets.
  Préférer le Bash tool aux commandes PowerShell.
- **`npx` uniquement** ; Python 3 en **stdlib seulement** (img2threejs), pas de `pip`.
- **Serveur de test** : `TaskStop` ne tue pas `next start` sous Windows ; libérer le port en tuant le
  PID qui l'écoute, après avoir lu sa ligne de commande. Tester sur `127.0.0.1` : le navigateur de
  Playwright garde l'ancienne page en cache sous `localhost` (retour R54).
- **`grep -c` sans résultat sort en code 1** et coupe une chaîne `&&` (retour R55).
- **Rapports d'agents** : un fait signalé « faux » ou « non sourcé » se vérifie à la source avant de
  toucher aux pages existantes (retour R56).

## Convention française

- Commentaires en français, denses et utiles (le pourquoi, pas le quoi).
- Commits en français : un sujet par commit, corps qui explique la raison.
- Identifiants de code en anglais ; textes d'interface dans la langue de l'app.

## Pipeline design (obligatoire, dans cet ordre)

1. **Graine** : un `DESIGN.md` de référence est copié dans `.claude/design-md/` ; sinon
   `taste-skill` seul. La graine s'adapte au projet, elle ne se copie jamais telle quelle.
2. **Direction** : `taste-skill` (design-taste-frontend) + `frontend-design` + `creative-direction`
   → **un mot de ton**, une **palette non conventionnelle**, **2 polices distinctives**, une densité
   (aérée ou dense, pas les deux), un **système de lumière** (fond, surfaces, élévations). Consigner
   le résultat dans `DESIGN.md` à la racine du projet.
3. **Exécution / vérification** : le skill `impeccable` (argument `shape`) (structure) → `craft` (finition) →
   `audit` / `critique` sur chaque écran. Un audit rouge se corrige, il ne se commente pas.
4. **Preuve** : `playwright-cli` captures mobile / tablette / desktop + Lighthouse via
   `chrome-devtools` (`lighthouse_audit`). Les chiffres vont dans le message de fin.

## Règles de craft (fusion de `react-design-craft` ; en cas de conflit, ce bloc prime)

- **Stance esthétique avant le code** : 2 polices distinctives (serif éditoriale + grotesque de
  caractère ; **Inter, Geist et Space Grotesk exclues par défaut**), 1 accent fort + 2-3 neutres
  riches sur un **fond teinté ou texturé, jamais blanc pur** ; violet-et-noir, néon et pastels
  basiques exclus par défaut ; un mot de ton tenu dans chaque décision.
- **Tokens** dans `@theme` (Tailwind v4) en `oklch` ; aucun hex sauvage dans les composants.
- **Mobile d'abord** : concevoir à 375 px, puis élargir ; zones tactiles ≥ 44 px ; navigation
  principale accessible au pouce ; jamais de tableau qui déborde sur mobile.
- **Construire par couches** : structure → typographie → couleur et surface → micro-détails
  (hover, transitions 150-300 ms, arrondis) → animation seulement si elle clarifie.
- Espacements en **multiples de 4 px** ; contraste **≥ 4,5:1** (AA) sur tout texte.
- Chaque élément interactif a un état **hover et focus visibles** ; ordre de tab logique.
- **Animations** : `motion/react`, **jamais `framer-motion`** ; GSAP pour les séquences ; easing sur
  mesure, jamais `linear` brut ; les skills `emil-animate` et `emil-animation-vocabulary` fixent le
  vocabulaire ; `emil-review-animations` relit avant de livrer.
- **Icônes : Phosphor, Tabler ou SVG maison ; lucide seulement si personnalisé et cohérent.**
  `@radix-ui/*` pour les primitives accessibles.
- **Pas de décor par défaut** : ni orbes flous, ni grille de points, ni sparkles, ni flèche qui
  glisse au hover ; ombres douces à une seule direction, jamais d'ombre portée partout.
- **États designés** : chargement (squelettes fidèles à la mise en page), vide (première visite,
  aucune donnée), erreur, succès ; jamais un simple « Loading… ».
- **Vidéo** : lecteur aux commandes dessinées (pas les contrôles natifs), affiche soignée, progression
  visible, reprise là où on s'est arrêté ; l'immersion vient de l'image, pas d'un cadre chargé.
- **Parcours** : une question par écran quand on interroge l'utilisateur, indicateur d'avancement,
  retour possible, validation claire ; la fin d'un parcours est un moment, pas une redirection sèche.
- **Données** : fixtures typées et réalistes dans `src/data/` (noms, dates, progressions crédibles),
  un seul point d'accès (store ou hooks), persistance locale quand la démo l'exige ; pas de Lorem.
- **Pas de reset CSS global** (`* { margin: 0 }`) : Tailwind s'en charge.
- Pas de `style={{ }}` quand une classe suffit ; pas d'animation sur chaque élément (effet de
  foire) ; pas de dégradé rainbow.
- Pas de composant générique sans personnalité (card blanche, bouton bleu, hero centré à dégradé).
- Un seul point focal par écran ; un moment « wow » par parcours, pas dix.
- 3D / images : GLB Draco ou meshopt, images AVIF/WebP, lazy hors viewport, **repli mobile**
  (scène allégée ou image) obligatoire ; la 3D reste réservée aux moments d'accueil.

## Signaux « vibecodé » à éviter

Huit **BLOQUANT**, numérotés comme dans `/bonds audit` (catégorie « Signaux vibecodés ») :

- **#1** dégradé violent dans le hero (`bg-gradient-to-*` entre teintes saturées éloignées).
- **#4** texte arc-en-ciel (`bg-clip-text` + dégradé à trois teintes ou plus).
- **#7** emojis dans les textes d'interface ou le README.
- **#9** tirets cadratins (—) dans les textes d'interface, en français comme en anglais.
- **#12** faux témoignages (« John Doe », « Sarah K. », blocs cinq étoiles répétés, « CEO at Acme »).
- **#15** la tournure « ce n'est pas X, c'est Y » / « it's not X, it's Y ».
- **#26 / #27** CGU ou politique de confidentialité absentes alors qu'un formulaire, une newsletter,
  un outil d'analytique ou un paiement existe (sans eux : AVERTISSEMENT).

Les 22 autres (AVERTISSEMENT) : skill `signaux-vibecodes` et `/bonds audit`. Pour une app, les plus
tentants sont #3 (fond blanc pur), #10 (Inter), #19 (tout arrondi), #21 (pas de squelette), #28 (hover partout).

## Rendu serveur (décision d'architecture, pas une optimisation)

**Tout rend côté serveur. Le client est une exception, nommée et justifiée.** Un contenu qui
n'existe qu'après l'hydratation est invisible pour GPTBot, ClaudeBot et PerplexityBot, qui
n'exécutent pas le JavaScript, et arrive en retard pour Google.

- Statique par défaut ; serveur à la demande quand le contenu dépend de la requête ; client
  seulement pour ce dont l'état n'a de sens que dans le navigateur.
- `"use client"` se pose sur la feuille, jamais sur la page. Un composant client accepte des
  enfants serveur : c'est la sortie quand un conteneur a besoin d'état mais pas son contenu.
- Les données se lisent avec `await` dans un composant serveur, jamais dans un `useEffect`.
- Les métadonnées passent par `generateMetadata`, jamais par du JavaScript client.
- **Critère de fin, vérifiable** : une phrase prise au milieu de chaque page importante se
  retrouve dans `curl -s <url>`. Si elle n'y est pas, la page n'est pas rendue côté serveur.

Détail, pièges et vérifications : skill `rendu-serveur`.

## Barre perf et accessibilité (bloquante)

| Mesure | Seuil | Outil |
|---|---|---|
| LCP | < 2,5 s sur mobile | `chrome-devtools` `lighthouse_audit` |
| CLS | < 0,1 | idem |
| INP | < 200 ms | idem |
| Animations | 60 fps, pas de jank, CPU 4× sur mobile | `chrome-devtools` trace perf |
| Contraste | AA (≥ 4,5:1) | Lighthouse a11y + skill `impeccable` (argument `audit`) |
| `prefers-reduced-motion` | repli statique respecté | émulation `chrome-devtools` / playwright |

## Pas-IA (résumé) — checklist complète : `/bonds audit`

Pas « fini » tant qu'un critère **BLOQUANT** échoue, sauf dérogation explicite d'Hugo consignée
dans `bonds-lock.json` (`derogations`). Visuel : Impeccable `/audit` propre, zéro Lorem, pas de
look par défaut, zéro signal vibecodé bloquant, un point focal, états designés. Texte :
`hermes-humanizer`, aucun tic d'IA. Code + git : pas de commentaire signature IA, README sans
emojis, commits crédibles. Perf / a11y : la barre ci-dessus.

## Arsenal installé

### Skills (`.claude/skills/`)
{{SKILLS_LIST}}

### Agents (`.claude/agents/`)
{{AGENTS_LIST}}

### MCP (`.mcp.json`)
{{MCP_LIST}}
<!-- bonds:end -->
