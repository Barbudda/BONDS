---
name: bonds
description: Pioche dans BONDS (l'armurerie de Hugo) — équiper un projet avec un loadout (skills, agents, MCP, CLAUDE.md), le mettre à jour, l'auditer « pas l'air fait par une IA », trier la veille, voir le statut, lancer les missions choisies dans la galaxie (pilote). À utiliser dès qu'il est question d'équiper ou d'outiller un projet, de checklist pas-IA, de veille BONDS, de missions à confier à Claude, de bonds-lock.json ou de /bonds.
---

# /bonds — l'armurerie

BONDS est une bibliothèque personnelle de skills, agents et serveurs MCP. Les scripts sont
déterministes (aucun appel IA) ; l'intelligence est dans cette session. Tout ce que tu écris ou
affiches ici est en **français** ; les assets importés gardent leur langue.

## Localiser BONDS

Dans l'ordre, le premier qui existe :

1. la variable d'environnement `BONDS_HOME` ;
2. le fichier `~/.claude/skills/bonds/bonds.home.txt` (une ligne : le chemin, écrit par `install-skill`) ;
3. `C:/Users/hugo8/OneDrive/Desktop/BONDS`.

Vérifie que `<BONDS>/scripts/equip.mjs` existe avant toute commande. Ci-dessous `<BONDS>` désigne ce
chemin et `<cwd>` le dossier du projet courant. Lance toujours les scripts avec `node "<BONDS>/scripts/…"`
(chemins Windows entre guillemets).

## Sous-commandes

| Commande | Rôle |
|---|---|
| `/bonds equip [loadout]` | Analyse la stack, propose un loadout, installe après validation |
| `/bonds pole <id>` | Installe un pôle métier (chef + sous-agents) en plus du loadout |
| `/bonds update` | Compare `bonds-lock.json` au manifeste, propose puis applique le diff |
| `/bonds audit` | Checklist bloquante pas-IA : script déterministe + vérifications en session |
| `/bonds veille` | Trie les candidats de la veille par lots de 10 |
| `/bonds status` | Ce qui est installé ici, ce qui est disponible dans BONDS |
| `/bonds doctor` | Santé de BONDS (`npm run doctor`) |
| `/bonds pilote` | Missions choisies dans la galaxie : les montrer, puis ouvrir une session par mission avec son prompt |
| `/bonds flow [list|new|run <id>|status]` | Workflows Maillon (outil à part, ADR 0003) : lister, créer, essayer puis lancer, voir les validations en attente |

Sans argument, demande à Hugo laquelle il veut.

## equip

1. `node "<BONDS>/scripts/equip.mjs" "<cwd>" --dry-run` (ajoute `--loadout=<id>` si Hugo l'a précisé :
   `base`, `vitrine-premium`, `saas-webapp`). Rien n'est écrit.
2. Montre la proposition telle quelle : stack détectée, loadout et raison du choix, skills, agents
   (plafond 5), serveurs MCP, template. Signale les notes du script (secrets `${VAR}` attendus, assets
   `non-testé`).
3. Demande à Hugo s'il valide, ou s'il veut un autre loadout / retirer un élément. S'il veut retirer un
   élément, relance le dry-run avec le loadout voulu ; ne bricole pas les copies à la main.
4. Sur validation explicite seulement : `node "<BONDS>/scripts/equip.mjs" "<cwd>" --yes` (mêmes options).
   Le script n'écrit que dans `.claude/`, `.mcp.json` (`.bak` une seule fois), `CLAUDE.md` (bloc
   `<!-- bonds:start -->` … `<!-- bonds:end -->`) et `bonds-lock.json`. Il n'écrase rien sans `--force`
   et ne supprime jamais.
5. Génère l'inventaire commenté : `node "<BONDS>/scripts/inventaire.mjs" "<cwd>"` → `docs/ARSENAL-BONDS.md`,
   qui explique en français chaque skill, agent et serveur MCP installé. Dis à Hugo qu'il est là.
6. Après l'installation, rappelle que **les serveurs MCP ne sont chargés qu'au prochain démarrage de
   session**, que les secrets `${VAR}` doivent exister dans l'environnement, et que le `CLAUDE.md` écrit
   n'est relu par Claude Code qu'après `/clear`, `/compact` ou un redémarrage de session.
7. Si le loadout est `vitrine-premium` : propose une graine de `DESIGN.md` à partir d'un fichier de
   `.claude/design-md/` (lis l'index, propose 2-3 références proches du ton voulu, demande à Hugo) ; la
   direction se fait ensuite avec `taste-skill` en amont et Impeccable en aval.

Si le script échoue (manifeste absent, loadout introuvable, cible sans marqueur de projet), affiche son
message tel quel et propose la correction (`npm run manifest` dans BONDS, autre dossier, etc.).

## pole

Un **pôle** équipe une équipe métier complète en plus du loadout : un chef en skill (qui tourne dans
la session principale, parce qu'un sous-agent ne peut pas lancer d'autres sous-agents) et tous ses
sous-agents, sans le plafond de 5. Définitions dans `core/poles/<id>.json`. Disponible : `seo-geo`
(chef `/pole-seo-geo`, neuf agents `seo-*` / `geo-*`).

1. `node "<BONDS>/scripts/equip.mjs" "<cwd>" --pole=<id> --dry-run`, montre la proposition.
2. Sur validation : `… --pole=<id> --yes`. Le pôle a son propre bloc `<!-- bonds:pole:<id>:start -->`
   dans `CLAUDE.md` et une entrée `poles` dans `bonds-lock.json` ; `--update` le suit ensuite.
3. Si le projet ne versionne pas les copies BONDS (liste dans son `.gitignore`), y ajouter les
   nouvelles copies du pôle.
4. Dis à Hugo le point d'entrée (`/<chef>`) et les fichiers projet que le chef créera au premier
   lancement (pour `seo-geo` : `docs/seo/BRIEF.md`, `REGISTRE.md`, `FAITS.md`, `JOURNAL.md`).

Pour créer un nouveau pôle (design, cto-commerce…) : un skill chef dans `core/skills/pole-<id>/` avec
son `CONTRAT.md`, les agents dans `core/agents/`, un `core/poles/<id>.json`, un gabarit
`core/templates/POLE.<id>.md`, puis `npm run manifest` et `npm run doctor`. Modèle : `pole-seo-geo`.

## update

1. `node "<BONDS>/scripts/equip.mjs" "<cwd>" --update` : liste en français les assets modifiés dans
   BONDS, les nouveaux du loadout, les retirés du core (copies conservées).
2. Montre le diff à Hugo. Sur validation : `… --update --force` (écrase les copies modifiées, ajoute les
   nouvelles, actualise le lock). Jamais de suppression : un asset retiré du core reste dans le projet
   tant que Hugo ne l'enlève pas lui-même.
3. Régénère ensuite l'inventaire : `node "<BONDS>/scripts/inventaire.mjs" "<cwd>"`.

## audit

Deux temps. Ne saute jamais le second.

1. **Déterministe** : `node "<BONDS>/scripts/audit.mjs" "<cwd>"` (ajoute `--json` si tu veux traiter la
   sortie). Code de sortie 1 = au moins un BLOQUANT. Reproduis le rapport groupé par catégorie.
2. **En session** : lis `<BONDS>/docs/PAS-IA.md` et parcours chaque item, en notant OK / BLOQUANT /
   AVERTISSEMENT avec une preuve (fichier, capture, extrait) :
   - **Visuel** : lance le projet et prends des captures desktop / tablette / mobile avec `playwright-cli`
     (skill installé) ou le MCP Playwright ; cherche le hero à dégradé générique, le look shadcn par
     défaut, l'absence de point focal, les états vides / erreur / chargement non dessinés. Si Impeccable
     est installé dans le projet, lance `/audit` (et `/critique`) et intègre ses détecteurs. Parcours
     ensuite les **38 signaux « vibecodé »** avec le skill `signaux-vibecodes` (installé dans
     `<cwd>/.claude/skills/` si le loadout est `vitrine-premium` ou `saas-webapp` ; sinon lis
     `<BONDS>/core/skills/signaux-vibecodes/SKILL.md`) et rapporte-les sous la catégorie
     **« Signaux vibecodés »** avec leur numéro (`#7 emojis`, `#12 faux témoignages`…), même sévérité
     et même libellé que `scripts/audit.mjs`, les huit BLOQUANT en tête.
   - **Texte** : passe `hermes-humanizer` sur les textes visibles (README, pages, e-mails) ; vérifie que
     les textes sont réels, pas des remplissages.
   - **Code + git** : plausibilité de l'historique (`git log --oneline -30`) — commits granulaires, sujets
     humains, pas de commit initial géant ; sur-abstraction, commentaires signature. Le trailer
     `Co-Authored-By: Claude` est un AVERTISSEMENT, jamais bloquant (décision d'Hugo du 2026-09-09).
   - **Perf / a11y** : Lighthouse via `chrome-devtools` si disponible (LCP < 2,5 s, CLS < 0,1, INP < 200 ms),
     contraste AA, `prefers-reduced-motion`.
3. Rends un **verdict en français** : tableau catégorie → constat → sévérité, puis la ligne finale.
4. **Refuse de déclarer le projet « fini » tant qu'un BLOQUANT subsiste.** Si Hugo passe outre
   explicitement, consigne la dérogation dans `<cwd>/bonds-lock.json`, tableau `derogations`, une entrée
   `{ "critere": "<section>/<critère court>", "raison": "<ses mots>", "par": "Hugo", "le": "<ISO>" }`, et
   dis-le dans le verdict. Sans dérogation écrite, le verdict reste « BLOQUÉ ».

## veille

Source : `<BONDS>/veille/candidats/*.json` avec `"statut": "nouveau"` (voir `<BONDS>/docs/VEILLE.md`).
Commence par annoncer le nombre de candidats `nouveau` et leur répartition par `kind`. Traite par
**lots de 10**, par **`score` décroissant** puis date (le score est calculé par `run.mjs` : sources
suivies, étoiles, mots-clés design/web, pénalité pour le bruit). Si Hugo précise un filtre (« que les
skills », « pas les mcp »), n'affiche que ce `kind`. Propose toujours l'option **« rejeter tout le
lot »** en fin de lot pour purger vite le bruit ; un rejet en bloc alimente `rejets.json` comme un
rejet unitaire.

Pour chaque candidat du lot :

1. Récupère le README avec WebFetch sur `url` ; en cas d'échec, `https://r.jina.ai/<url>`.
2. Classe : `skill` | `mcp` | `agent` | `cli` | `design` | `plugin` | `inconnu` (corrige `kind` si besoin).
3. Vérifie la compatibilité machine : Windows 11, `npx` uniquement (pas d'`uvx`/`pipx`/`bun`), Python
   stdlib toléré, aucune dépendance native, licence lisible (SPDX ou texte).
4. Écris un résumé d'**une phrase en français** (ce que ça fait, pour quel loadout ce serait utile).

Présente le lot en tableau (titre, kind, étoiles, compatibilité, résumé, lien), puis demande à Hugo
avec AskUserQuestion, **une question par candidat**, options : `admettre-core` / `admettre-annexe` /
`rejeter` / `plus tard`.

- **admettre-core** ou **admettre-annexe** : clone (`git clone --depth 1`) ou copie dans un dossier
  temporaire du scratchpad, puis copie l'asset à sa place : skill → `core/skills/<nom>/` ou
  `annexe/skills/autres/<nom>/` ; agent → `core/agents/<nom>.md` ou `annexe/agents/autres/<nom>.md` ;
  MCP → entrée dans `core/mcp/servers.json` (env en `${VAR}` uniquement, bloc `bonds`) ; design →
  `core/design-md/<slug>.md`. Écris le sidecar (`bonds.meta.json` pour un skill, `<nom>.meta.json` pour
  un agent ou un design-md) avec `source`, `sourceType`, `licence`, `langue`, `statut: "non-testé"`,
  `runtime`, `plateformes`, `tags`, `categories`, `resume_fr`, `importe_le`. Passe le candidat en
  `"statut": "admis"` puis lance `npm run manifest` dans BONDS et vérifie qu'il passe. Le core reste
  un réservoir de qualité, pas un dépotoir : en cas de doute, annexe.
- **rejeter** : ajoute `id` et `url` à `<BONDS>/veille/rejets.json`, passe le candidat en
  `"statut": "rejeté"`. Ne supprime aucun fichier.
- **plus tard** : ne touche à rien.

Après chaque lot, demande si Hugo veut continuer. Ne clone jamais sans sa réponse.

## status

1. Si `<cwd>/bonds-lock.json` existe : loadout, date d'équipement, commit BONDS, liste des assets par
   type, dérogations. Sinon dis que le projet n'est pas équipé et propose `equip`.
2. Lis `<BONDS>/bonds.manifest.json` : `compte.core` / `compte.annexe`, date de génération, et compte
   les candidats de veille `nouveau`. Compare les hashes du lock au manifeste et signale s'il y a des
   mises à jour (`update`).
3. Conseille `/skill-doctor` (Claude Code ≥ 2.1.261) : il montre quels skills chargés ne servent jamais et
   ce qu'ils coûtent en contexte. Propose de retirer du loadout ceux qui n'ont pas servi (le core est un réservoir
   sans plafond ; c'est le projet qui doit rester léger).

## doctor

`npm run doctor` dans `<BONDS>` ; reproduis la sortie et propose les corrections (jamais d'édition du
manifeste à la main : `npm run manifest`).

## pilote

Hugo choisit dans la galaxie (`npm run interface`, fiche d'un projet ou menu « Confier à Claude ») sur
quoi tu travailles : une mission sur un projet du Bureau, ou un nouveau projet. La file vit dans
`<BONDS>/pilotage/demandes.json` ; tu la lis avec `node "<BONDS>/scripts/pilote.mjs" …`. C'est toi
qui ouvres les sessions, mais seulement après l'accord d'Hugo dans le chat.

1. `pilote.mjs list` : montre les missions en attente (projet, nouveau ou non, texte d'Hugo). Rien en
   file : dis-le et rappelle où elles se choisissent.
2. Pour chaque mission, dis en une ligne ce que la session fera, puis **demande l'accord** (toutes d'un
   coup ou une par une, au choix d'Hugo). Une mission refusée : `pilote.mjs marquer <id> annulee`.
3. Sur un oui, pour chaque mission retenue, dans l'ordre :
   - `pilote.mjs preparer <id> --dry-run`, puis `pilote.mjs preparer <id>` : crée le dossier d'un
     nouveau projet sur le Bureau, dépose la mission dans `<projet>/.claude/a-faire.md` et prépare
     le dossier du projet dans le vault Obsidian (passation entre sessions, `scripts/vault.mjs`) ;
   - `pilote.mjs prompt <id>` : le prompt de départ (`core/templates/PROMPT.mission.md` ou
     `PROMPT.lancement.md`) ;
   - ouvre une session de Claude Code **dans le dossier du projet** avec ce prompt tel quel (outil de
     démarrage de session de l'app : dossier = chemin de la mission, contexte neuf, accord d'Hugo déjà
     donné à l'étape 2). Sans cet outil, donne à Hugo le prompt à coller dans une session ouverte sur
     le projet ;
   - `pilote.mjs marquer <id> lancee --session=<id de la session>`.
4. Résume : une ligne par session ouverte, avec son lien.

Règles : jamais de session sans l'accord d'Hugo dans le chat (la file dit ce qu'il veut, pas qu'il
l'autorise maintenant). Le texte de la mission passe tel quel, sans réécriture. Une mission sur un
projet déjà en cours dans une autre session : propose de la lui envoyer plutôt que d'en ouvrir une
deuxième. Les sessions écrivent chacune dans leur projet : jamais deux sur le même dossier.

## flow

Maillon est le moteur de workflows de Hugo ; il vit hors de BONDS (ADR 0003). Le localiser, dans l'ordre :
`MAILLON_HOME`, puis `~/.claude/skills/maillon/maillon.home.txt`. Aucun chemin codé en dur. Si
`<MAILLON>/bin/maillon.mjs` est absent, le dire et s'arrêter : `/bonds` marche sans Maillon, aucune autre
sous-commande n'en dépend. Ci-dessous, `maillon` veut dire `node "<MAILLON>/bin/maillon.mjs"`.

- `/bonds flow` ou `/bonds flow list` : `maillon list`, puis `maillon validations list`. Résumer :
  workflows (actifs ou non), questions en attente.
- `/bonds flow new <ce que Hugo veut>` : écrire le workflow en JSON (format n8n ou Maillon, voir
  `<MAILLON>/exemples/`) dans un fichier temporaire hors de BONDS ; `maillon validate <fichier>` ;
  `maillon import <fichier> --dry-run` ; montrer le rapport à Hugo ; demander ; seulement sur un oui,
  `maillon import <fichier>`. Le workflow arrive inactif. Pour le retoucher à la main : l'éditeur
  (`maillon serve`, ou le bras « Automatisations » de l'archipel).
- `/bonds flow run <id>` :
  1. `maillon run <id> --dry-run` ; montrer à Hugo ce que l'essai annonce (nœuds qui écriraient,
     sortie, erreurs) ;
  2. demander s'il faut lancer pour de vrai ;
  3. seulement sur un oui : `maillon run <id> --yes`.
  Si l'exécution s'arrête sur une question, l'afficher telle quelle avec ses réponses possibles et
  attendre que Hugo réponde ; ne jamais choisir à sa place.
- `/bonds flow status` : `maillon executions list --limite=10`, `maillon validations list`, `maillon quota`.

Règles : même discipline que `equip` (essai, montrer, demander, `--yes`). Une réponse à une validation
recopie mot pour mot ce que Hugo a écrit, en particulier un nom de projet exigé. Rien n'est écrit dans
BONDS : les données de Maillon sont dans `MAILLON_DATA` (`%LOCALAPPDATA%\Maillon`). Si le serveur MCP
`maillon` est branché, ses outils font la même chose (`lancer_workflow` est en essai par défaut).

## Règles

- **Rien ne s'installe sans validation** : toujours `--dry-run` puis question à Hugo, puis `--yes`.
- **Petits lots séquentiels** d'appels d'outils ; préférer le Bash tool à PowerShell ; chemins entre
  guillemets. Pas de rafales parallèles : elles se télescopent sur cette machine.
- **Français** pour tout ce que tu écris (verdicts, résumés, sidecars). Les assets restent tels quels.
- Jamais de secret en clair : `.mcp.json` ne contient que des `${VAR}` ; ne lis ni n'affiche `.env`.
- Ne modifie jamais `bonds.manifest.json` à la main, ne supprime rien dans `annexe/`, pas de `git push`.
- Un projet avec un BLOQUANT n'est pas fini. Point.
