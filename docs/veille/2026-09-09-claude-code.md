# Veille Claude Code — 15 juillet → 9 septembre 2026

> Digest rédigé le 2026-09-09 pour BONDS. Fenêtre : v2.1.211 (2026-07-15) → v2.1.266 (2026-09-08).
> Sources ouvertes : `CHANGELOG.md` et `feed.xml` du dépôt `anthropics/claude-code`, API GitHub
> (dates des releases, commits de `anthropics/skills` et `anthropics/claude-plugins-official`,
> `marketplace.json` officiel), pages `code.claude.com/docs/en/*.md`, annonces Anthropic (Opus 5,
> Fable 5.1), index `anthropic.com/engineering` et `claude.com/blog`, README des dépôts candidats.
> Chaque ligne cite sa source ; rien n'est déduit de mémoire.

## Résumé

Deux mois denses côté Claude Code (55 versions). Ce qui compte pour BONDS :

1. **La doctrine « ne pas tout injecter » est maintenant outillée par Anthropic** : `/skill-doctor`
   (v2.1.261) mesure ce que chaque skill coûte en contexte et signale ceux jamais invoqués ; la doc
   rappelle que chaque description compte à chaque tour et est tronquée à 1 536 caractères.
   `/bonds equip` doit s'appuyer dessus pour calibrer les loadouts (45 skills en core aujourd'hui, cap
   ADR : 30-40).
2. **Le skill officiel `frontend-design` a été réécrit le 2026-09-03 pour « éviter les défauts
   génériques »** : liste explicite des tics visuels de page générée (un mot accentué dans un titre,
   labels en capitales, numéros 01/02/03 décoratifs, entrées fade-and-slide-up, les trois « looks IA »
   crème/serif/terracotta, noir/vert acide, broadsheet). C'est la meilleure matière première depuis le
   cadrage pour `docs/PAS-IA.md` et le skill `signaux-vibecodes`.
3. **Modèles** : Opus 5 (2026-07-24, défaut Max/Pro, 1M) puis Fable 5.1 (2026-09-01, défaut `fable`,
   1M, cache reads −75 %, effort « High » par défaut dans Claude Code). Les templates et agents de BONDS
   ne doivent nommer aucun modèle en dur (`model: sonnet` vu dans un agent core).
4. **Plugins** : nouvelles sources `archive` (zip + sha256) et `command` (mode `link`), `--plugin-dir`
   sur un dossier de plugins, `claude plugin validate --json` qui valide aussi un `.claude/skills` nu.
   `veille/sources/marketplaces.mjs` doit lire ces nouveaux formats ; `doctor.mjs` peut déléguer la
   validation des SKILL.md.
5. **Marketplace officiel** : `superdesign` ajouté le 2026-08-11 (compte requis), `modern-web-guidance`
   (Google Chrome, Apache-2.0, npx) et `mattpocock-skills` (MIT) à évaluer face à taste-skill /
   superpowers. Skills officiels `discernment-nudge` et `academy-guide` : sans intérêt pour BONDS.
6. **Rien côté blog engineering** depuis le 23 avril 2026 ; le blog claude.com ne publie que des cas
   clients sur la période.

## Nouveautés Claude Code (changelog vérifié)

Dates = `published_at` des releases GitHub. Citation = ligne du `CHANGELOG.md`.

| Date | Version | Quoi (ligne du changelog) | Impact BONDS |
|---|---|---|---|
| 2026-09-04 | 2.1.261 | « Added `/skill-doctor` to show which loaded skills go unused and what they cost in context, so you can prune them » (la doc dit « requires v2.1.252 or later ») | Fort : outil de calibrage des loadouts. `/bonds status`/`audit` doit conseiller `/skill-doctor` après une semaine d'usage ; les résultats alimentent la promotion core/annexe. |
| 2026-09-08 | 2.1.265 | « Added support for pointing `--plugin-dir` at a folder of plugins: each child folder with a manifest loads, and children added or removed while running are picked up » | Moyen : alternative à la copie pour tester un loadout sans toucher au projet (`claude --plugin-dir`). À noter, pas de changement du modèle copie + lock. |
| 2026-09-08 | 2.1.265 | « Windows: Fixed Read, Write and Edit refusing every file ("symlink resolution changed after permission was checked") when running inside an AppContainer or restricted-token sandbox » | Faible : à connaître si un jour un projet refuse toute écriture. |
| 2026-09-03 | 2.1.260 | « Improved auto-compact for 1M-context models: Opus and Fable sessions now compact shortly before the 1M-token limit » ; « Added a likely cause for prompt-cache misses […] to `/cost` » | Faible : la doc `prompt-caching` confirme qu'une édition de CLAUDE.md « doesn't reach the running session until `/clear`, `/compact`, or a restart » → `/bonds equip` doit le dire après avoir écrit CLAUDE.md. |
| 2026-09-02 | 2.1.259 | « Added `--json` to `claude plugin validate` for a machine-readable validation report » | Moyen : `doctor.mjs` peut lancer `claude plugin validate --json` sur `core/` et `annexe/`. |
| 2026-09-01 | 2.1.257 | « Added Claude Fable 5.1 (`claude-fable-5-1`), now the default Fable model — 1M context, $10/$50 per Mtok with $0.25/Mtok cache reads » ; « Added `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` […] ignoring per-spawn and agent-definition model overrides » | Voir Modèles. Les agents core avec `model:` en dur peuvent être forcés par l'utilisateur : ne pas compter dessus. |
| 2026-09-01 | 2.1.257 | « Changed `--add-dir`, `/add-dir`, and `additionalDirectories` to refuse network paths (UNC shares […]) […] on Windows use a mapped drive letter » | Faible : OneDrive est un chemin local, pas concerné ; à garder en tête pour `BONDS_HOME`. |
| 2026-08-28 | 2.1.251 | « Changed the default commit trailer to `Co-Authored-By: Claude Code` when the active model isn't a recognized Claude model » | Moyen : le grep de `audit.mjs` / `PAS-IA.md` (« Co-Authored-By: Claude ») doit couvrir la variante « Claude Code ». |
| 2026-08-28 | 2.1.251 | « Added `PreModelSwitch` and `PostModelSwitch` hook events » ; « Changed `CLAUDE_CODE_SUBAGENT_MODEL` to set the default subagent model rather than override everything: an agent definition's `model:` […] now take precedence » | Nul (décision 16 : pas de preset hooks). |
| 2026-08-28 | 2.1.251 | « Improved `/schedule` to explain that MCP servers configured in Claude Code can't be attached to cloud routines » | Confirme que les routines cloud n'ont ni fichiers locaux ni MCP locaux : la veille reste sur le Planificateur Windows. |
| 2026-08-27 | 2.1.248 | « Added `--restricted` […] removes the built-in tools that run commands or code and `WebFetch` » ; « Added `experimental.cacheTtl` (`"5m"` or `"1h"`) to agent frontmatter » ; « Improved the Workflow tool's prompt footprint […] moved into a bundled `workflow-authoring` skill » | Faible. `cacheTtl` : optionnel sur les agents core longs (design-craft-expert). |
| 2026-08-26 | 2.1.247 | « Changed Sonnet 5's default auto-compact window to its full 1M context » ; « Added the `SendFeedback` tool » | Faible (modèles). |
| 2026-08-25 | 2.1.246 | « Improved `/cd`: the new directory's project settings, hooks, `.mcp.json` servers […], skills, and agents now take effect right after the move » | Faible : après `/bonds equip` dans une session déjà ouverte, `/cd .` n'est pas documenté comme rechargement ; rester sur « relance la session ». |
| 2026-08-25 | 2.1.243 | « Added `modelPicker` setting » ; « Added `promptCacheTtl` and `subagentPromptCacheTtl` settings » ; « Improved startup time […] binary is now zstd-compressed » | Nul. |
| 2026-08-21 | 2.1.239 | « Windows: cross-session messaging is now available, so Claude Code sessions across your machines can message each other with `SendMessage` and find each other with `ListAgents` » | Nul pour BONDS ; utile à savoir (sessions BONDS ↔ projet). |
| 2026-08-20 | 2.1.237 | « Added a built-in "Concise" output style: Claude leads with results and skips preamble and narration » | Faible : complète `token-economy` ; à mentionner dans `CLAUDE.base.md` comme réglage conseillé (pas imposé : décision 16). |
| 2026-08-19 | 2.1.236 | « Added `ANTHROPIC_DEFAULT_MODEL` environment variable: sets the model new sessions start on » | Nul. |
| 2026-08-17 | 2.1.234 | « Removed the "Default teammate model" setting from `/config`; agent-team teammates now use the leader's model » ; « Security: […] CLAUDE.md includes […] now reject Windows NT-namespace (`\??\`) paths » | Nul. |
| 2026-08-14 | 2.1.233 | « Improved `claude plugin validate` to check a bare `.claude/skills` directory, reporting SKILL.md files whose frontmatter fails to parse » | Moyen : validation officielle des SKILL.md de BONDS, en complément du parseur `yaml` de `scripts/lib/frontmatter.mjs`. |
| 2026-08-12 | 2.1.229 | « Added plugin marketplace `command` sources: a local command […] prints the plugin directory, which is re-resolved each session and applied without a restart; `mode: "link"` uses it in place » | Moyen : `marketplaces.mjs` doit tolérer `source: {command}` ; option future « marketplace BONDS locale en mode link ». |
| 2026-08-11 | 2.1.228 | « Changed the Write tool so newer models can overwrite an existing file they haven't read this session, matching the Edit tool's rules » | Faible : les garde-fous « jamais d'écrasement » de `equip.mjs` restent côté script ; rappeler dans les templates de lire avant d'écraser. |
| 2026-08-07 | 2.1.224 | « Added `archive` plugin source: install plugins from a zip over HTTPS without git or npm, with optional SHA-256 pinning » ; « Added cross-session `SendMessage` […] (macOS and Linux) » ; « Removed the 200-subagent-per-session spawn cap » | Moyen : `marketplaces.mjs` doit lire `source: "archive"` (`url`, `sha256`). |
| 2026-08-06 | 2.1.223 | « Changed `/review` to be an alias of `/code-review`, which reviews the current diff or a PR […]; use `/code-review ultra` for a deep cloud review » | Moyen : doublon possible avec l'agent `code-reviewer` (ECC) du loadout saas-webapp. |
| 2026-08-04 | 2.1.221 | « Improved Windows startup: process creation times are now read via a native kernel32 call instead of spawning PowerShell » ; « Changed plugins installed from `/plugin` to activate immediately when safe » ; « Added a `prompt-audit` subcommand to the `claude-api` skill » | Faible. |
| 2026-07-24 | 2.1.219 | « Added Claude Opus 5 (`claude-opus-5`), now the default Opus model — 1M context, fast mode at $10/$50 per Mtok » ; « Added `DirectoryAdded` hook » ; « Changed dynamic workflows to default to a medium size guideline (aim for fewer than 15 agents) » | Voir Modèles. |
| 2026-07-22 | 2.1.218 | « Changed skills with `context: fork` to run in the background by default; opt out per skill with `background: false` » ; « Added `yes`/`no`/`on`/`off`/`1`/`0` […] as accepted values for skill and plugin frontmatter booleans » ; « Changed agent markdown files to reject agent names containing `:` » ; « Changed `/code-review` to run as a background subagent » | Moyen : `build-manifest.mjs`/`doctor.mjs` doivent normaliser ces booléens (le paquet `yaml` en 1.2 lit `yes` comme chaîne) et refuser `:` dans les noms d'agents. Vérifier les skills core en `context: fork`. |
| 2026-07-22 | 2.1.218 | « Fixed Windows paths with `\u`-prefixed segments (like `C:\Users\unicorn`) being corrupted into CJK characters in tool inputs » | Faible : explique d'éventuels échecs passés sur `C:\Users\…`. |
| 2026-07-21 | 2.1.217 | « Added a cap on concurrently-running subagents (default 20 […]) » ; « Changed subagents to no longer spawn nested subagents by default; set `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` to allow deeper nesting » | Moyen : un agent core qui délègue à d'autres agents (ex. directeur créatif → motion-designer) ne peut plus le faire par défaut ; relire les agents core. |
| 2026-07-18 | 2.1.214 | « Fixed `>` and `>>` under the PowerShell tool on Windows PowerShell 5.1 writing UTF-16LE files that other tools couldn't read as UTF-8 » ; « Added an ISO `modified` timestamp to memory file frontmatter » | Faible : confirme la consigne « préférer Bash à PowerShell » de `CLAUDE.md`. |
| 2026-07-17 | 2.1.212 | « Added a session-wide limit on WebSearch tool calls (default 200 […]) » ; « Added a per-session cap on subagent spawns (default 200 […]) » | Faible : `/bonds veille` (WebFetch par candidat) reste loin de la limite. |

Documentation consultée le 2026-09-09 (non datée dans les pages) :

- `docs/en/skills` : table des champs de frontmatter (`paths`, `user-invocable`, `disable-model-invocation`,
  `context: fork` + `background`, `model`, `effort`, `hooks`, `shell: powershell`, `metadata`, `license`,
  `compatibility`) ; « the combined `description` and `when_to_use` text is truncated at 1,536 characters
  in the skill listing » ; « Every skill in the skill listing adds to your context on every turn ».
- `docs/en/memory` : `.claude/rules/*.md` avec `paths:` (chargement à la demande), auto memory (quatre
  types `user|feedback|project|reference`, « It also skips anything your CLAUDE.md files already say »,
  `autoMemoryEnabled`, `~/.claude/projects/<project>/memory/`).
- `docs/en/sub-agents` : frontmatter `memory: user|project|local`, `isolation: worktree`, `effort`,
  `skills` (préchargement), `mcpServers`, `experimental.cacheTtl` ; noms sans `:`.
- `docs/en/sandboxing` : « Native Windows is not supported. On Windows, run Claude Code inside a WSL2
  distribution. »
- `docs/en/routines` (cloud, Pro/Max, `/schedule`, intervalle min 1 h, « No (fresh clone) » pour les
  fichiers locaux) et `docs/en/desktop-scheduled-tasks` (local, app ouverte, 1 min, MCP par fichiers).
- `docs/en/agent-teams` : « experimental and disabled by default », `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`.
- `docs/en/workflows` : script JS orchestrant des sous-agents, dispo « on all paid plans […] On Pro, turn
  them on from the Dynamic workflows row in `/config` ».
- `docs/en/skills#run-evals-with-skill-creator` : plugin `skill-creator@claude-plugins-official`,
  `evals/evals.json`, `benchmark.json` avec/sans skill (billet du 2026-03-03, antérieur à la fenêtre).
- `docs/en/security-guidance` et `docs/en/claude-security` : plugins officiels de revue sécurité (le
  second « Linux, macOS, or Windows », rapport SARIF).

## Skills et plugins officiels

### `anthropics/skills` (Apache-2.0 par skill, 175 375 étoiles, markdown → Windows OK)

| Date | Commit | Quoi | Impact BONDS |
|---|---|---|---|
| 2026-09-03 | `41bbe19` « Update frontend-design skill to avoid generic design defaults (#1713) » | Réécriture de `skills/frontend-design/SKILL.md` (+36/−20). Extraits : « Avoid these default typographic treatments; they are the commonest tells of a generated page: accenting just a single word or phrase in a headline […] using all caps for labels […] adding unnecessary typographic labels above content » ; « fade-and-slide-up entrances on each section and hover transitions on every card are the generic default and read as AI-generated » ; « AI-generated design right now clusters around three looks: (1) a warm cream background (near #F4F1EA) with a high-contrast serif display and a terracotta accent; (2) a near-black background with a single bright acid-green or vermilion accent; (3) a broadsheet-style layout with hairline rules, zero border-radius » ; « Default to line lengths of less than 80 characters » ; « numbered markers (01 / 02 / 03) […] only appropriate if the content actually is a sequence ». | **Fort.** À admettre en core tel quel (`core/skills/frontend-design`, source git `anthropics/skills` sous-chemin `skills/frontend-design`) et à reprendre dans `docs/PAS-IA.md` (volet visuel) et `core/skills/signaux-vibecodes`. |
| 2026-09-01 | `5304866` claude-api : Fable 5.1 / Mythos 5.1, cost-optimize | Skill API. | Nul (BONDS n'appelle pas l'API). |
| 2026-08-21 | `3b3fad9` claude-api : guide Python 0.x → 1.x | idem | Nul. |
| 2026-08-17 | `f379e5a` « Add discernment-nudge skill » | Ajoute 2-3 questions de vérification après une réponse à enjeu ; « Skip it when the user […] is writing code they will run ». | Nul pour le code ; éventuel intérêt pour la relecture de textes marketing. À noter, pas à admettre. |
| 2026-08-17 / 08-18 | `89dcaa3` + `0a64e39` « academy-guide » | Recommande des cours Claude Academy. | Nul. |
| 2026-08-13 | `f6656c1` claude-api : `prompt-audit` | Audit de prompts écrits pour d'anciens modèles. | Nul. |
| 2026-07-24 | `b29e7cf` claude-api : Opus 5 | — | Nul. |
| 2026-07-17 | `fa0fa64` docx/pptx/xlsx | — | Nul. |

### `anthropics/claude-plugins-official` (292 plugins au 2026-09-09, Apache-2.0, 36 075 étoiles)

Ajouts sur la fenêtre (commits « Add … plugin ») : `mongodb-atlas` (08-10), `google-cloud-storage` (08-11),
**`superdesign` (08-11, #5185)**, `unity` (08-24), `activecampaign` et `scandit-sdk` (08-28),
`qodo-standards` (09-08). Retrait : `aws-dev-toolkit` (08-14).

| Plugin | Source / licence / étoiles | Install | Windows | Impact BONDS |
|---|---|---|---|---|
| `superdesign` (ajouté 2026-08-11) | `superdesigndev/superdesign-skill`, MIT, 529 ★, poussé 2026-08-21 | `/plugin install superdesign@claude-plugins-official` **+** `npm i -g @superdesign/cli` **+** `superdesign login` (compte superdesign.dev) | Oui (npm) | Concurrent direct de taste-skill + impeccable (« Stop shipping AI-slop UI […] default shadcn everything »). Compte SaaS requis → **annexe**, à tester avant tout. |
| `modern-web-guidance` (bump 2026-09-08) | `GoogleChrome/modern-web-guidance`, Apache-2.0, 2 159 ★, poussé 2026-09-07, « preview release » | `npx modern-web-guidance@latest install` ou `/plugin marketplace add GoogleChrome/modern-web-guidance` puis `/plugin install modern-web-guidance@googlechrome` (aussi dans le marketplace officiel) | Oui (Node) | Guides token-efficient « View Transitions, container queries, subgrid, oklch, text-wrap » soutenus par Chrome + Edge : colle au volet perf/a11y de PAS-IA et à vitrine-premium. **Candidat core** après test sur un vrai projet (pas de doublon dans core). |
| `mattpocock-skills` (bump 2026-09-08) | `mattpocock/skills`, MIT, 257 565 ★, poussé 2026-09-04 | `/plugin install mattpocock-skills` (marketplace officiel) ou `npx skills add mattpocock/skills` | Oui (markdown) | « grilling, spec/ticket flows, TDD, code review, domain modelling » : recouvre `writing-plans`, `brainstorming`, `test-driven-development` (superpowers) du loadout base. À comparer en annexe, pas à empiler. |
| `security-guidance` v2.0.7 (officiel) | `./plugins/security-guidance` | `/plugin install security-guidance@claude-plugins-official` | Oui | Revue sécurité automatique « on edits » + « on Stop » via hooks : recouvre `ecc-security-review` + agent `security-expert` de saas-webapp. Apporte ses propres hooks (hors décision 16 : c'est un plugin, pas un preset BONDS) → à noter dans le template saas-webapp comme option. |
| `hyperframes` (bump 2026-09-05) | `heygen-com/hyperframes`, Apache-2.0, 48 260 ★ | marketplace officiel | Non vérifié (rendu vidéo) | « Write HTML. Render video » : pistes pour hero vidéo en vitrine premium. À noter seulement. |
| `remember` (bump 2026-09-08) | `Digital-Process-Tools/claude-remember`, licence non déclarée, 167 ★ | marketplace officiel | ? | Redondant avec l'auto memory intégrée. Rien. |

Déjà en core sous une autre forme : `figma` (MCP), `context7` (MCP, commit du 2026-09-08 : URL taguée
`client=claude-code-plugin`), `playwright-cli`.

## Modèles

| Date | Modèle | Source | Ce qu'il faut retenir |
|---|---|---|---|
| 2026-07-24 | **Claude Opus 5** (`claude-opus-5`) | https://www.anthropic.com/news/claude-opus-5 ; changelog 2.1.219 | « It's the new default model on Claude Max, and the strongest model on Claude Pro » ; « offered in Fast mode, where it runs around 2.5 times the default speed » ; « much stronger at verifying its work and iterating carefully until it succeeds ». API : 5 $/25 $ par Mtok, 1M de contexte (changelog). `model-config` : « Opus 5 requires Claude Code v2.1.219 or later ». |
| 2026-09-01 | **Claude Fable 5.1** (`claude-fable-5-1`) | https://www.anthropic.com/claude-fable-and-mythos-5-1 ; changelog 2.1.257 ; `model-config` | 10 $/50 $ par Mtok, cache reads 0,25 $ (−75 %), 1M de contexte ; « Fable 5.1 defaults to High effort in Claude Code » ; alias `fable` → 5.1 depuis v2.1.255 ; « Fable 5.1 and Claude Mythos 5.1 are the same model, but with different levels of safeguards ». |
| 2026-08-26 | Sonnet 5 (sorti avant la fenêtre, v2.1.197 du 2026-07-01) | changelog 2.1.247 | « Changed Sonnet 5's default auto-compact window to its full 1M context ». `model-config` : défaut Anthropic API = Opus 5 / Sonnet 5. |

Conséquence pour BONDS : les sessions `/bonds` tournent sur Fable 5.1 en effort High ; les agents core
ne doivent pas figer un modèle (`model: sonnet` trouvé dans un agent core — préférer `inherit` ou rien),
et `CLAUDE_CODE_SUBAGENT_MODEL_FORCE` peut de toute façon l'écraser.

## Ce que BONDS doit changer

Concret, par fichier, dans l'ordre de valeur :

1. **`docs/PAS-IA.md` + `core/skills/signaux-vibecodes/SKILL.md`** — intégrer la liste des tics du
   `frontend-design` du 2026-09-03 (un mot accentué dans un titre, labels en capitales, labels
   typographiques superflus, numéros 01/02/03 sans séquence réelle, fade-and-slide-up par section +
   hover sur chaque carte, les trois looks « crème/serif/terracotta », « noir/vert acide », « broadsheet
   hairline »), plus « lignes < 80 caractères ». Bloquant au même titre que Lorem Ipsum.
2. **`core/skills/frontend-design/`** (nouveau) — `git clone anthropics/skills`, copier
   `skills/frontend-design` (SKILL.md + LICENSE.txt Apache-2.0), sidecar `bonds.meta.json`
   (`source: anthropics/skills`, `statut: non-testé`, catégories vitrine-premium + saas-webapp), puis
   `npm run manifest && npm run doctor`. Retirer un doublon `taste-*` du core si le cap 30-40 est dépassé
   (45 aujourd'hui).
3. **`skill/bonds/SKILL.md`** —
   - `equip` : après écriture de `CLAUDE.md`, dire explicitement « relance la session ou `/clear` : le
     CLAUDE.md n'est pas relu à chaud » (doc `prompt-caching`) ;
   - `status`/`audit` : proposer `/skill-doctor` (≥ v2.1.252) et lire son rapport pour suggérer des
     retraits du loadout ;
   - `audit` (volet code + git) : le motif « Co-Authored-By » doit couvrir `Claude Code` (changelog
     2.1.251) — avertissement, jamais bloquant (décision du 2026-09-09).
4. **`scripts/doctor.mjs`** — (a) lancer `claude plugin validate --json` sur `core/` et `annexe/` quand
   `claude` ≥ 2.1.259 est présent, en plus du parseur `yaml` ; (b) avertir si `description` +
   `when_to_use` > 1 536 caractères (tronqué dans le listing) ; (c) refuser `:` dans les noms
   d'agents ; (d) normaliser les booléens `yes/no/on/off/1/0` du frontmatter (2.1.218).
5. **`scripts/build-manifest.mjs`** — même normalisation des booléens ; exposer `context: fork` /
   `background` / `paths` dans le manifeste pour que `equip` sache quels skills tournent en sous-agent
   d'arrière-plan par défaut.
6. **`veille/sources/marketplaces.mjs`** — accepter les entrées `source: "archive"` (`url`, `sha256`)
   et `source: {command}` / `mode: "link"` ; extraire l'URL du dépôt pour la fiche candidat.
7. **`veille/sources/atom-feeds.mjs`** (`REPOS`) — ajouter `GoogleChrome/modern-web-guidance`,
   `mattpocock/skills`, `superdesigndev/superdesign-skill`, `anthropics/claude-plugins-official`
   (`commits.atom`, pour les « Add … plugin »). Nouveau collecteur optionnel `docs-llms.mjs` : hash de
   `https://code.claude.com/docs/llms.txt` pour repérer les nouvelles pages de doc.
8. **`core/templates/CLAUDE.base.md`** — trois lignes : aucun modèle nommé en dur ; « Concise »
   (2.1.237) conseillé comme output style ; « lis avant d'écraser » (2.1.228, le Write n'exige plus la
   lecture préalable). Ajouter un pointeur vers `.claude/rules/` avec `paths:` pour les règles longues
   (la règle de 200 lignes de la doc `context-window`).
9. **`core/templates/CLAUDE.saas-webapp.md`** — mentionner `security-guidance@claude-plugins-official`
   comme option (plugin officiel, hooks fournis par le plugin) à la place d'empiler `ecc-security-review`
   + `security-expert` ; signaler que `/code-review` intégré recouvre l'agent `code-reviewer`.
10. **`core/agents/*.md`** — retirer `model: sonnet` (ou `inherit`) ; envisager `memory: project` sur
    `design-craft-expert` et `effort: high` sur les agents de revue ; vérifier qu'aucun agent core ne
    suppose la délégation imbriquée (désactivée par défaut depuis 2.1.217).
11. **`docs/ADMISSION.md`** — pour passer un skill à `vérifié`, proposer (optionnel) l'A/B
    `skill-creator` (`evals/evals.json`, `benchmark.json` avec/sans skill) en plus du « a tourné dans un
    vrai projet ».
12. **`annexe/`** — fiches à évaluer : `superdesign` (compte requis), `mattpocock-skills` (vs
    superpowers), `modern-web-guidance` (candidat core après test), `discernment-nudge` (noter).

Hors périmètre confirmé : sandbox (WSL2 seulement), routines cloud (pas de fichiers locaux ni MCP
locaux — la veille reste sur `schtasks`), agent teams (expérimental), hooks `PreModelSwitch` /
`DirectoryAdded` (décision 16 : pas de preset hooks).
