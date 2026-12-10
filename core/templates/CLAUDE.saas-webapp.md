<!-- bonds:start -->
# CLAUDE.md — {{PROJECT_NAME}}

> Équipé par BONDS le {{DATE}} — loadout `{{LOADOUT}}` (SaaS / web app).
> **Ne pas éditer entre les balises `bonds:start` / `bonds:end`** : ce bloc est régénéré par
> `/bonds update`. Écrire les règles propres au projet au-dessus ou en dessous du bloc.
> Ce qui est installé ici (source, hash, date) est tracé dans `bonds-lock.json`.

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

1. **Docs fraîches d'abord** : avant de coder contre une API ou une lib externe (Next, Supabase,
   Prisma, Drizzle, Stripe, Clerk…), consulte **context7** — la mémoire d'entraînement peut
   être périmée.
2. **Comprendre avant de modifier** : `git status` / `git diff` (MCP git) avant toute modification.
3. **Mémoire des décisions** : décisions importantes via **memory** ; structurantes (schéma,
   auth, facturation) → ADR dans `docs/adr/`.
4. **Vérifier l'UI** : après un changement d'interface, ouvre l'écran (playwright-cli ou MCP
   playwright), capture, rejoue le parcours utilisateur de bout en bout.
5. **Raisonnement structuré** : tâche complexe → **sequential-thinking** avant d'agir.
6. **Agents pour le complexe** : `security-expert` **avant** tout changement auth / secrets /
   réseau / paiement ; `database-expert` pour un schéma ou une migration ; `api-expert` pour un
   contrat d'API ; `backend-expert` pour la logique serveur.
7. **Plan bref puis exécution** : grosse modif → plan court, validation, puis exécution.
8. **Tester puis documenter** : typecheck + tests (unitaires et parcours), puis doc.
9. **Autonomie sur le réversible** : avance seul quand l'action est réversible.

## Garde-fous (demander validation avant)

- `rm -rf`, `git reset --hard`, `git clean -fd`, suppression de fichiers importants.
- `git push`, merge de PR, déploiement en **production**.
- `drop`, `truncate`, migration ou écriture sur une **base de production** ; toute commande
  Supabase ou Prisma qui touche autre chose que la base locale ou de preview.
- Tout **achat, paiement, inscription, action juridique** ; tout appel Stripe hors mode test.
- Publication d'un **secret** : les clés vivent dans `.env` (git-ignoré) et dans les variables
  d'environnement Vercel, jamais dans le code, un commit ou un message.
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
- **`npx` uniquement** ; Python 3 en **stdlib seulement**, pas de `pip`.
- **Serveur de test** : `TaskStop` ne tue pas `next start` sous Windows ; libérer le port en tuant le
  PID qui l'écoute, après avoir lu sa ligne de commande. Tester sur `127.0.0.1` : le navigateur de
  Playwright garde l'ancienne page en cache sous `localhost` (retour R54).
- **`grep -c` sans résultat sort en code 1** et coupe une chaîne `&&` (retour R55).
- **Rapports d'agents** : un fait signalé « faux » ou « non sourcé » se vérifie à la source avant de
  toucher aux pages existantes (retour R56).

## Convention française

- Commentaires en français, denses et utiles (le pourquoi, pas le quoi).
- Commits en français : un sujet par commit, corps qui explique la raison.
- Identifiants de code, noms de tables et de colonnes en anglais ; textes d'interface dans la
  langue du produit.

## Pipeline design (version SaaS)

1. **Système** : `DESIGN.md` (copié dans `.claude/design-md/`) est le **design system** du
   produit : tokens, composants, états, densité. Il est tenu à jour à chaque nouvel écran.
2. **Direction** : `taste-skill` + `react-design-craft` → un mot de ton, palette non
   conventionnelle, 2 polices distinctives, tokens `oklch` dans `@theme`, grille 4 px, hover et
   focus visibles, `motion/react` (jamais `framer-motion`), pas de composant générique.
3. **Chaque écran passe Impeccable** : le skill `impeccable` (argument `shape`) → `craft` → `audit`. Un tableau de
   bord, un formulaire ou un écran vide méritent le même soin qu'une landing.
4. **Preuve** : `playwright-cli` captures des états (vide, chargement, erreur, succès) +
   Lighthouse via `chrome-devtools` sur les pages publiques.

## Règles de craft (priment sur `react-design-craft` en cas de conflit)

- **Polices** : 2 polices distinctives (serif éditoriale + grotesque de caractère) ; Inter, Geist
  et Space Grotesk exclues par défaut. **Palette** : 1 accent fort + neutres riches sur un fond
  teinté, jamais blanc pur ; violet-et-noir, néon et pastels basiques exclus par défaut.
- **Icônes : Phosphor, Tabler ou SVG maison ; lucide seulement si personnalisé et cohérent.**
- **Pas de décor par défaut** : ni orbes flous, ni grille de points, ni sparkles, ni flèche qui
  glisse au hover ; ombres douces à une seule direction.
- **Démonstration réelle du produit** sur la landing (capture ou vidéo de l'app, jamais une
  illustration abstraite) ; **témoignages réels ou aucun**.
- **Squelettes de chargement** (`Skeleton`, `animate-pulse`) sur chaque écran de données, avec
  états vide / erreur / succès dessinés.
- **CGU et politique de confidentialité réelles, obligatoires** : un SaaS a toujours un
  formulaire, un outil d'analytique ou un paiement.
- Sections asymétriques plutôt que trois cartes ou trois tarifs en rang par réflexe.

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

## Règles backend

- **Revue de code** : `/code-review` (alias `/review`, tourne en sous-agent d'arrière-plan) couvre la
  revue du diff ; l'agent `code-reviewer` sert pour une relecture ciblée, pas en doublon. Le plugin officiel
  `security-guidance` (`/plugin install security-guidance@claude-plugins-official`) est une option en plus
  de `ecc-security-review`, jamais un preset BONDS.
- `ecc-backend-patterns` pour la structure serveur ; `ecc-frontend-patterns` côté client.
- **Revue sécurité avant merge** : `ecc-security-review` + agent `security-expert` sur tout ce
  qui touche auth, sessions, uploads, webhooks, paiements, permissions.
- **Migrations relues** avant d'être appliquées : réversibles, nommées, jamais générées puis
  appliquées dans le même souffle sur une base partagée.
- **Supabase : RLS activé par défaut** sur chaque table, politiques écrites et testées ; la
  clé `service_role` ne quitte jamais le serveur. `supabase-postgres-best-practices` pour les
  index et les requêtes.
- **Aucun secret** dans le code, les tests ou les fixtures ; `.env.example` documente les
  variables attendues sans valeur.
- Validation des entrées à la frontière (zod ou équivalent), erreurs typées, logs sans données
  personnelles.

## Déploiement Vercel

- **Preview d'abord** : chaque branche se déploie en preview ; on vérifie le parcours et
  Lighthouse dessus, pas en local seulement.
- **Production sur validation** d'Hugo uniquement, après preview verte et migrations appliquées
  sur la base cible.
- Variables d'environnement gérées dans Vercel (par environnement), jamais copiées dans le dépôt.

## Pas-IA (résumé) — checklist complète : `/bonds audit`

Pas « fini » tant qu'un critère **BLOQUANT** échoue, sauf dérogation explicite d'Hugo consignée
dans `bonds-lock.json` (`derogations`). Visuel : Impeccable `/audit` propre sur chaque écran,
zéro Lorem, pas de look shadcn par défaut, zéro signal vibecodé bloquant, états vide / erreur /
chargement designés. Texte : `hermes-humanizer`, aucun tic d'IA. Code + git : pas de commentaire
signature IA, pas de sur-abstraction, README sans emojis, commits crédibles. Perf / a11y :
LCP < 2,5 s, CLS < 0,1, INP < 200 ms, contraste AA, `prefers-reduced-motion`.

## Arsenal installé

### Skills (`.claude/skills/`)
{{SKILLS_LIST}}

### Agents (`.claude/agents/`)
{{AGENTS_LIST}}

### MCP (`.mcp.json`)
{{MCP_LIST}}
<!-- bonds:end -->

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

