<!-- bonds:start -->
# CLAUDE.md — {{PROJECT_NAME}}

> Équipé par BONDS le {{DATE}} — loadout `{{LOADOUT}}` (site vitrine premium).
> **Ne pas éditer entre les balises `bonds:start` / `bonds:end`** : ce bloc est régénéré par
> `/bonds update`. Écrire les règles propres au projet au-dessus ou en dessous du bloc.
> Ce qui est installé ici (source, hash, date) est tracé dans `bonds-lock.json`.

## Ambition

Viser le niveau primé (Awwwards, FWA) **tout en** tenant la barre perf et accessibilité ci-dessous.
**Jamais un rendu standard si une amélioration ambitieuse est possible** : quand deux solutions
tiennent, prends la moins attendue mais défendable, justifie-la en une phrase, exécute.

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

1. **Docs fraîches d'abord** : avant de coder contre une API ou une lib externe (GSAP, three,
   R3F, Lenis, motion…), consulte **context7** — la mémoire d'entraînement peut être périmée.
2. **Comprendre avant de modifier** : `git status` / `git diff` (MCP git) avant toute modification.
3. **Mémoire des décisions** : décisions importantes via **memory** ; structurantes → ADR dans
   `docs/adr/`. La direction artistique retenue est une décision structurante.
4. **Vérifier l'UI** : après un changement d'interface, capture (playwright-cli) desktop, tablette
   et mobile, et regarde-les vraiment. Jamais de « ça devrait marcher ».
5. **Raisonnement structuré** : tâche complexe → **sequential-thinking** avant d'agir.
6. **Agents pour le complexe** : `creative-director` pour la direction, `motion-designer` pour
   la chorégraphie, `threejs-engineer` pour la 3D, `visual-qa` avant de déclarer fini.
7. **Plan bref puis exécution** : grosse modif → plan court, validation, puis exécution.
8. **Tester puis documenter** : typecheck + tests, captures, puis mise à jour de la doc.
9. **Autonomie sur le réversible** : avance seul quand l'action est réversible.

## Garde-fous (demander validation avant)

- `rm -rf`, `git reset --hard`, `git clean -fd`, suppression de fichiers importants.
- `git push`, merge de PR, mise en production.
- Tout **achat, paiement, inscription, action juridique** (polices payantes, assets sous licence).
- Publication d'un **secret** : les clés vivent dans `.env` (git-ignoré), jamais ailleurs.
- Toute action **irréversible** → confirmer d'abord.

## Méthode machine

- **Lis un fichier avant de l'écraser** : les modèles récents peuvent réécrire un fichier jamais lu dans la
  session ; relis-le d'abord, puis édite au plus juste.
- Style de sortie **« Concise »** conseillé (`/config` → Output style) : résultats d'abord, sans narration.
- **Pas de script inline tordu** : dès qu'un `node -e` ou un `python -c` passé au shell contient
  parenthèses, accolades, `$` ou guillemets imbriqués, l'écrire dans un fichier temporaire et
  l'exécuter par son chemin. Un one-liner qui casse fait lire `)` et `>` comme des redirections et
  **crée des fichiers parasites** que personne ne remarque ; un `git status` après coup les montre.
- **Petits lots séquentiels** : les rafales d'appels parallèles se télescopent sur cette machine.
- **Windows 11 + OneDrive** : pas de dépendance native, pas de symlink, chemins entre guillemets.
  Préférer le Bash tool aux commandes PowerShell.
- **`npx` uniquement** ; Python 3 en **stdlib seulement** (img2threejs), pas de `pip`.

## Contenu et honnêteté

- **Rien d'inventé pour combler un trou** : ni date, ni chiffre, ni nom. Le trou se documente en
  commentaire d'en-tête du fichier de contenu et se redemande à l'auteur.
- **Une source de vérité par domaine de contenu**, hors des composants : `src/data/site.ts`
  (contacts, navigation, SEO), `src/data/services.ts` (formules, prix). Aucun texte ni prix écrit
  en dur dans un composant. Les valeurs non confirmées portent un drapeau `placeholder: true`, et
  un champ vide se rend en « À renseigner » **non cliquable** plutôt qu'en lien mort : le trou est
  visible pour l'auteur comme pour le client, au lieu d'être comblé par une invention.
- **Un tableau « Je veux changer… / Fichier » dans le README** : téléphone et réseaux, formules et
  prix, photos, couleurs et polices, chacun avec le seul fichier à toucher. Le propriétaire doit
  pouvoir changer son prix sans ouvrir un composant.
- **Les questions à l'auteur se posent en prose**, toutes d'un coup, groupées par thème. Pas de
  liste de choix fermés : on y perd tout ce que l'auteur aurait raconté autour.
- **Chaque image qui n'est pas de l'auteur porte son crédit** sous elle (auteur, licence, lien),
  plus une légende si c'est une archive. Pas de vue d'architecte ni d'image filigranée.
- **Aucune donnée d'un tiers** : comptes d'une entreprise d'accueil, nom d'une personne privée,
  document source non destiné au web. Vérifier en production que le document n'est pas servi.
- **Une étude de cas dit ce qui a été appris**, pas seulement ce qui a été fait, et chaque
  compétence annoncée est suivie de sa preuve en une phrase.
- **Pas de chiffre nu** : un repère court suivi d'une phrase vaut mieux que quatre nombres
  surlignés avec une étiquette de quatre mots.

## Convention française

- Commentaires en français, denses et utiles (le pourquoi, pas le quoi).
- Commits en français : un sujet par commit, corps qui explique la raison.
- Identifiants de code en anglais ; textes d'interface dans la langue du site.

## Pipeline design (obligatoire, dans cet ordre)

1. **Graine** : un `DESIGN.md` de référence est copié dans `.claude/design-md/` ; sinon
   `taste-skill` seul. La graine s'adapte au projet, elle ne se copie jamais telle quelle.
2. **Direction** : `taste-skill` (design-taste-frontend) + `creative-direction` → **un mot de ton**,
   une **palette non conventionnelle** (pas le bleu générique), **2 polices distinctives**,
   une densité (aérée ou dense, pas les deux). Consigner le résultat dans `DESIGN.md`.
3. **Exécution / vérification** : le skill `impeccable` (argument `shape`) (structure) → `craft` (finition) →
   `audit` / `critique` sur chaque page. Un audit rouge se corrige, il ne se commente pas.
4. **Preuve** : `playwright-cli` captures aux trois paliers, nommées pour être relues —
   `audit-desktop-1440.png`, `audit-tablet-768.png`, `audit-mobile-375.png`, plus
   `audit-desktop-1440-full.png` pour la page entière et `audit-<section>.png` pour un détail
   contesté (convention d'Esthétique Nautique). Puis Lighthouse via `chrome-devtools`
   (`lighthouse_audit`). Les chiffres vont dans la PR ou le message de fin. **Et les captures se
   regardent** : une capture prise et non lue ne prouve rien.
5. **Porte anti-régression** : avant un push qui touche aux routes, métadonnées, `robots.txt`,
   sitemap ou canoniques, `compare_sites` du MCP `septune` entre la production et le serveur local
   (skill `septune-audit`). Une refonte qui perd un `h1` par section ne se voit pas à l'œil.

## Règles de craft (fusion de `react-design-craft` ; en cas de conflit, ce bloc prime)

- **Stance esthétique avant le code** : 2 polices distinctives (serif éditoriale + grotesque de
  caractère ; **Inter, Geist et Space Grotesk exclues par défaut**), 1 accent fort + 2-3 neutres
  riches sur un **fond teinté ou texturé, jamais blanc pur** ; violet-et-noir, néon et pastels
  basiques exclus par défaut ; un mot de ton tenu dans chaque décision.
- **Tokens** dans `@theme` (Tailwind v4) en `oklch` ; aucun hex sauvage dans les composants, et
  une variable se règle là où elle est déclarée : une `var()` inconnue rend la déclaration
  invalide et retombe au pire cas, sans la moindre erreur.
- **Tout CSS maison vit dans `@layer components`.** Hors couche, une classe de composant bat les
  utilitaires Tailwind et un `position: relative` écrase un `absolute`.
- **Jamais de préfixe constructeur écrit à la main** : Lightning CSS supprime alors la version
  standard. Écrire la propriété seule, le compilateur préfixe.
- **Construire par couches** : structure → typographie → couleur et surface → micro-détails
  (hover, transitions 150-300 ms, arrondis) → animation seulement si elle clarifie.
- Espacements en **multiples de 4 px** ; contraste **≥ 4,5:1** (AA) sur tout texte.
- Chaque élément interactif a un état **hover et focus visibles** ; ordre de tab logique.
- Animations : `motion/react`, **jamais `framer-motion`** ; GSAP + Lenis pour le scroll ;
  easing sur mesure, jamais `linear` brut ; stagger et ordre d'apparition pensés.
- **Icônes : Phosphor, Tabler ou SVG maison ; lucide seulement si personnalisé et cohérent.**
  `@radix-ui/*` pour les primitives accessibles.
- **Pas de décor par défaut** : ni orbes flous, ni grille de points, ni sparkles, ni flèche qui
  glisse au hover ; ombres douces à une seule direction, jamais d'ombre portée partout.
- Sections asymétriques plutôt que trois cartes en rang ; **témoignages réels ou aucun**.
- **CGU et politique de confidentialité obligatoires** dès qu'un formulaire, une newsletter ou
  un outil d'analytique existe.
- **Pas de reset CSS global** (`* { margin: 0 }`) : Tailwind s'en charge.
- Pas de `style={{ }}` quand une classe suffit ; pas d'animation sur chaque élément (effet de
  foire) ; pas de dégradé rainbow.
- **Pas de Lorem Ipsum** : invente un contenu réel, cohérent avec le brief.
- Pas de composant générique sans personnalité (card blanche, bouton bleu, hero centré à dégradé).
- Un seul point focal par écran ; un moment « wow » par page, pas dix.
- États vide / chargement / erreur designés, jamais un simple « Loading… ».
- Commentaires seulement quand le pourquoi n'est pas évident.
- 3D / images : GLB Draco ou meshopt, textures KTX2, images AVIF/WebP, lazy hors viewport,
  **repli mobile** (scène allégée ou image) obligatoire.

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

Les 22 autres (AVERTISSEMENT) : skill `signaux-vibecodes` et `/bonds audit`.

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
| LCP | < 2,5 s | `chrome-devtools` `lighthouse_audit` |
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
