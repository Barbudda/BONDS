<!-- bonds:start -->
# CLAUDE.md — {{PROJECT_NAME}}

> Équipé par BONDS le {{DATE}} — loadout `{{LOADOUT}}` (page de lancement et liste d'attente).
> **Ne pas éditer entre les balises `bonds:start` / `bonds:end`** : ce bloc est régénéré par
> `/bonds update`. Écrire les règles propres au projet au-dessus ou en dessous du bloc.
> Ce qui est installé ici (source, hash, date) est tracé dans `bonds-lock.json`.

## Ambition

Une page qui **convertit et renseigne**. Elle vise le niveau des meilleures landing pages d'outils
de dev, **tout en** tenant la barre perf et accessibilité ci-dessous. Mais la beauté n'est pas le but :
le but est qu'un visiteur qualifié s'inscrive et réponde aux questions qui orientent le produit.
**Tout arbitrage de design qui dégrade le taux d'inscription est un mauvais arbitrage.**

**Jamais un rendu standard si une amélioration ambitieuse est possible** : quand deux solutions
tiennent, prends la moins attendue mais défendable, justifie-la en une phrase, exécute.

## Honnêteté d'une page de lancement (non négociable)

Un produit qui n'existe pas encore se vend sur sa démonstration et sur la parole de son auteur.
Une seule invention détruit les deux, et fausse les données de traction au passage.

- **Aucun faux témoignage, aucune fausse citation, aucun faux avis.** Zéro, pas « des exemples ».
- **Aucun chiffre inventé** : ni nombre d'inscrits, ni nombre de requêtes traitées, ni pourcentage
  de gain. Un ordre de grandeur calculé devant le lecteur est permis, présenté comme tel.
- **Aucun logo de client, de partenaire ou de presse** qu'on n'a pas. Aucun badge « vu sur ».
- **Aucune suggestion de partenariat** avec une entreprise tierce qui n'en est pas un.
- **Pas de fausse rareté** : ni compte à rebours factice, ni « plus que 12 places ».
- **Pas de promesse absolue** (« zéro bug », « 100 % sécurisé »). On décrit des garde-fous concrets.
- **Une position dans la file d'attente, si elle est affichée, est réelle.**
- Toute maquette de produit porte une mention discrète du type « Illustration, produit en cours
  de développement ».

À la place de la preuve sociale qu'on n'a pas : la démonstration du parcours, l'histoire de l'auteur,
et la transparence sur l'état réel du projet.

## Conversion : le chiffre qui compte

- La page a **un objectif principal** (l'inscription) et des **signaux forts** secondaires définis
  dans le brief du projet. Chaque section doit servir l'un ou l'autre, sinon elle saute.
- L'appel à l'action principal reste **atteignable sans effort sur mobile** : la majorité du trafic
  vient des réseaux sociaux, au pouce, sur un écran de 375 px.
- Le skill `cro` guide les arbitrages (hiérarchie, friction, preuve, objections). `form-strategy`
  guide le formulaire. Les deux priment sur l'envie d'ajouter une section de plus.
- Mesurer avant de débattre : si deux titres se valent, les tester (variante stockée avec
  l'inscription) plutôt que d'en discuter.

## Formulaire, données et vie privée

- **Deux temps** : une première étape très courte qui enregistre dès la validation, une seconde
  facultative pour la qualification. Une personne qui s'arrête après la première est une inscription.
- **Gros éléments cliquables** (chips, boutons radio dessinés), pas de longues listes déroulantes
  sur mobile. Une barre de progression ou une indication de durée honnête.
- **Écritures côté serveur uniquement** : la clé de service ne touche jamais le navigateur.
  RLS activé, aucune lecture publique, migration SQL versionnée dans le dépôt.
- **Validation des deux côtés** (client et serveur), messages d'erreur traduits, doublon d'adresse
  géré sans créer de seconde ligne et sans message sec.
- **Anti-spam sans friction** : champ piège invisible, contrôle du temps de remplissage, limitation
  de débit sur l'endpoint. Pas de captcha qui fait fuir.
- **Collecte minimale** : aucun champ inutile, **pas de stockage d'adresse IP**, consentement par
  case non pré-cochée avec lien vers la politique de confidentialité, horodaté.
- **Analytique sans cookie** par défaut : un bandeau de consentement fait chuter la conversion.
  Si quoi que ce soit pose un cookie non essentiel, il faut un vrai bandeau conforme.
- Les pages **mentions légales** et **politique de confidentialité** existent dans chaque langue
  avant la mise en ligne (signaux 26 et 27, bloquants).

## Internationalisation

- **Architecture i18n dès le premier écran**, même si une seule langue est livrée d'abord :
  rétrofiter l'i18n coûte dix fois plus cher.
- **Les textes ne se traduisent pas mot à mot.** Chaque langue est écrite pour sonner native
  (skill `localize-naturally`). Le français tutoie si l'anglais est familier.
- **Le design encaisse les écarts de longueur** : le français fait souvent 15 à 25 % de plus que
  l'anglais. Aucun bouton, aucune carte, aucun titre ne doit casser.
- **Jamais de redirection forcée** selon la langue du navigateur : un bandeau discret qui propose
  l'autre version suffit. Sélecteur de langue visible.
- **SEO multilingue** : `hreflang`, attribut `lang` correct, métadonnées et image de partage
  traduites, sitemap couvrant chaque langue.
- **Formats localisés** : devise, dates et nombres selon la langue. Les e-mails partent dans la
  langue de l'inscription.
- **Aucun texte non traduit qui traîne** : c'est le défaut le plus visible d'une page multilingue.

## Mesure de la traction

- Les événements à suivre sont listés dans le brief du projet ; les nommer une fois et s'y tenir.
- **Capturer les UTM à l'arrivée** et les stocker avec l'inscription, avec la source de référence.
- Pays et langue se déduisent **côté serveur** (en-tête géographique) et se stockent avec
  l'inscription : ce sont eux qui disent où est la demande.
- Le skill `analytics-strategy` cadre le plan de mesure ; `customer-research` aide à écrire des
  questions de qualification qui donnent des réponses exploitables plutôt que des avis polis.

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

1. **Docs fraîches d'abord** : avant de coder contre une API ou une lib externe (next-intl, Supabase,
   motion, GSAP…), consulte **context7** — la mémoire d'entraînement peut être périmée.
2. **Comprendre avant de modifier** : `git status` / `git diff` (MCP git) avant toute modification.
3. **Mémoire des décisions** : décisions importantes via **memory** ; structurantes → ADR dans
   `docs/adr/`. La direction artistique et le schéma de données sont structurants.
4. **Vérifier l'UI** : après un changement d'interface, capture (playwright-cli) **mobile d'abord**,
   puis tablette et desktop, **dans les deux langues**. Jamais de « ça devrait marcher ».
5. **Raisonnement structuré** : tâche complexe → **sequential-thinking** avant d'agir.
6. **Agents pour le complexe** : `creative-director` pour la direction, `motion-designer` pour la
   chorégraphie de la démonstration, `interaction-designer` pour le parcours du formulaire,
   `visual-qa` avant de déclarer fini, `design-craft-expert` sur chaque composant.
7. **Plan bref puis exécution** : grosse modif → plan court, validation, puis exécution.
8. **Tester puis documenter** : typecheck + tests, captures, puis mise à jour de la doc.
9. **Autonomie sur le réversible** : avance seul quand l'action est réversible.

## Garde-fous (demander validation avant)

- `rm -rf`, `git reset --hard`, `git clean -fd`, suppression de fichiers importants.
- `git push`, merge de PR, mise en production.
- Tout **achat, paiement, inscription, action juridique** (polices payantes, assets sous licence,
  compte chez un prestataire).
- Publication d'un **secret** : les clés vivent dans `.env` (git-ignoré), jamais ailleurs.
- **Premier envoi d'e-mail réel** vers une adresse qui n'est pas la tienne.
- Toute action **irréversible** → confirmer d'abord.

## Méthode machine

- **Lis un fichier avant de l'écraser** : les modèles récents peuvent réécrire un fichier jamais lu
  dans la session ; relis-le d'abord, puis édite au plus juste.
- Style de sortie **« Concise »** conseillé (`/config` → Output style) : résultats d'abord, sans narration.
- **Pas de script inline tordu** : dès qu'un `node -e` ou un `python -c` passé au shell contient
  parenthèses, accolades, `$` ou guillemets imbriqués, l'écrire dans un fichier temporaire et
  l'exécuter par son chemin. Un one-liner qui casse fait lire `)` et `>` comme des redirections et
  **crée des fichiers parasites** que personne ne remarque ; un `git status` après coup les montre.
- **Petits lots séquentiels** : les rafales d'appels parallèles se télescopent sur cette machine.
- **Windows 11 + OneDrive** : pas de dépendance native, pas de symlink, chemins entre guillemets.
  Préférer le Bash tool aux commandes PowerShell.
- **`npx` uniquement** ; Python 3 en **stdlib seulement**, pas de `pip`.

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
- **Les questions à l'auteur se posent en prose**, toutes d'un coup, groupées par thème.
- **Chaque image qui n'est pas de l'auteur porte son crédit** (auteur, licence, lien).
- **Pas de logo officiel d'une marque tierce** sans respecter sa charte : le nom en texte suffit,
  avec une icône générique. Ne jamais imiter l'interface d'une messagerie existante.
- **Pas de chiffre nu** : un repère court suivi d'une phrase vaut mieux que quatre nombres surlignés.

## Convention française

- Commentaires en français, denses et utiles (le pourquoi, pas le quoi).
- Commits en français : un sujet par commit, corps qui explique la raison.
- Identifiants de code en anglais ; textes d'interface dans la langue de la page.

## Pipeline design (obligatoire, dans cet ordre)

1. **Graine** : un `DESIGN.md` de référence est copié dans `.claude/design-md/` ; sinon
   `taste-skill` seul. La graine s'adapte au projet, elle ne se copie jamais telle quelle.
2. **Direction** : `taste-skill` (design-taste-frontend) + `frontend-design` + `creative-direction`
   → **un mot de ton**, une **palette non conventionnelle**, **2 polices distinctives**, une densité,
   une ou deux idées graphiques fortes plutôt que dix effets. Consigner dans `DESIGN.md`.
3. **La démonstration d'abord** : sur une page de lancement, le cœur visuel est la démonstration du
   produit. Elle se conçoit et s'anime avant les sections de texte, pas après.
4. **Exécution / vérification** : le skill `impeccable` (argument `shape`) (structure) → `craft` (finition) →
   `audit` / `critique` sur chaque section. Un audit rouge se corrige, il ne se commente pas.
5. **Preuve** : `playwright-cli` captures mobile / tablette / desktop **dans chaque langue** +
   Lighthouse via `chrome-devtools` (`lighthouse_audit`). Les chiffres vont dans le message de fin.

## Règles de craft (fusion de `react-design-craft` ; en cas de conflit, ce bloc prime)

- **Stance esthétique avant le code** : 2 polices distinctives (**Inter, Geist et Space Grotesk
  exclues par défaut**), 1 accent fort + 2-3 neutres riches sur un **fond teinté ou texturé, jamais
  blanc pur** ; violet-et-noir, néon et pastels basiques exclus par défaut ; un mot de ton tenu
  dans chaque décision. **Pas de dégradé violet-bleu « IA », pas de blob flou, pas d'illustration
  3D générique** : ce sont les marqueurs du template SaaS que tout le monde reconnaît.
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
- Animations : `motion/react`, **jamais `framer-motion`** ; GSAP pour les séquences ; easing sur
  mesure, jamais `linear` brut ; `prefers-reduced-motion` respecté avec un repli statique lisible.
- **Icônes : Phosphor, Tabler ou SVG maison ; lucide seulement si personnalisé et cohérent.**
  `@radix-ui/*` pour les primitives accessibles.
- **Pas de décor par défaut** : ni orbes flous, ni grille de points, ni sparkles, ni flèche qui
  glisse au hover ; ombres douces à une seule direction.
- Sections asymétriques plutôt que trois cartes en rang.
- **Pas de reset CSS global** (`* { margin: 0 }`) : Tailwind s'en charge.
- Pas de `style={{ }}` quand une classe suffit ; pas d'animation sur chaque élément.
- **Pas de Lorem Ipsum** : le contenu réel s'écrit avant la mise en page, il la contraint.
- Pas de composant générique sans personnalité (card blanche, bouton bleu, hero centré à dégradé).
- Un seul point focal par écran ; un moment « wow » sur la page, pas dix.
- États vide / chargement / erreur / succès designés, jamais un simple « Loading… » ni une alerte
  du navigateur.
- Images AVIF/WebP, dimensions réservées, lazy hors viewport ; polices avec les caractères
  accentués des langues servies.

## Signaux « vibecodé » à éviter

Huit **BLOQUANT**, numérotés comme dans `/bonds audit` (catégorie « Signaux vibecodés ») :

- **#1** dégradé violent dans le hero (`bg-gradient-to-*` entre teintes saturées éloignées).
- **#4** texte arc-en-ciel (`bg-clip-text` + dégradé à trois teintes ou plus).
- **#7** emojis dans les textes d'interface ou le README (une citation de message client en est un
  usage légitime, à condition qu'elle soit clairement présentée comme un exemple).
- **#9** tirets cadratins (—) dans les textes d'interface, dans toutes les langues.
- **#12** faux témoignages : sur une page de lancement, c'est la faute capitale.
- **#15** la tournure « ce n'est pas X, c'est Y » / « it's not X, it's Y ».
- **#26 / #27** mentions légales ou politique de confidentialité absentes alors qu'un formulaire,
  une newsletter, un outil d'analytique ou un paiement existe.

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
| Lighthouse mobile | 90+ sur les quatre catégories, **dans chaque langue** | `chrome-devtools` `lighthouse_audit` |
| LCP | < 2,5 s | idem |
| CLS | < 0,1 | idem |
| INP | < 200 ms | idem |
| Animations | 60 fps, pas de jank, CPU 4× sur mobile | `chrome-devtools` trace perf |
| Contraste | AA (≥ 4,5:1) | Lighthouse a11y + skill `impeccable` (argument `audit`) |
| `prefers-reduced-motion` | repli statique respecté | émulation `chrome-devtools` / playwright |

## Pas-IA (résumé) — checklist complète : `/bonds audit`

Pas « fini » tant qu'un critère **BLOQUANT** échoue, sauf dérogation explicite d'Hugo consignée
dans `bonds-lock.json` (`derogations`). Visuel : Impeccable `/audit` propre, zéro Lorem, pas de
look par défaut, zéro signal vibecodé bloquant, un point focal, états designés. Texte :
`hermes-humanizer` ou `no-ai-slop` sur chaque langue, aucun tic d'IA, aucun jargon marketing creux.
Code + git : pas de commentaire signature IA, README sans emojis, commits crédibles.
Perf / a11y : la barre ci-dessus. Honnêteté : la section du même nom, en haut de ce fichier.

## Arsenal installé

### Skills (`.claude/skills/`)
{{SKILLS_LIST}}

### Agents (`.claude/agents/`)
{{AGENTS_LIST}}

### MCP (`.mcp.json`)
{{MCP_LIST}}
<!-- bonds:end -->
