# ADR 0001 — Cadrage de BONDS

- **Statut** : Accepté

- **Date** : 2026-09-08

- **Contexte** : plan de cadrage validé par Hugo après cinq vagues de questions (copie intégrale ci-dessous).

---

# BONDS — l'armurerie : plan d'implémentation

## Contexte

Hugo veut **BONDS** (`C:\Users\hugo8\OneDrive\Desktop\BONDS`, vide) : une armurerie personnelle de
skills, agents et MCP dans laquelle chaque session Claude Code pioche projet par projet, pour que le
résultat « n'ait pas l'air fait par une IA », plus une **veille** qui découvre les nouveaux outils.

L'exploration (7 agents + lecture directe) a montré que **Second** contient déjà tout le matériau :
un hub de 150 skills (`~/.second/skills`), un catalogue de 14 MCP (`~/.second/mcp/servers.json`),
~31 agents + 10 workers, un `ProjectProvisioner` (analyze → recommend → provision, ADR 0005) et une
veille « Actus » basée sur WebSearch. Mais Second est **en pause** (logs arrêtés au 18 juillet 2026),
et le matériau est dupliqué à la main dans 5 projets (même `.mcp.json` copié 4 fois, `writing-plans`
présent 5 fois, `.mcp.json.bak` périmés). Le concept BONDS est déjà écrit par Hugo dans
`ObidianVault\_Capacités de Second\` avec l'avertissement « ne pas tout injecter ».

### Décisions prises avec Hugo (5 vagues de questions)

| # | Sujet | Décision |
|---|---|---|
| 1 | Second | En pause → **BONDS absorbe le hub `~/.second`** et devient la source de vérité ; Second sera repointé plus tard |
| 2 | Forme | **Dossier + manifeste généré + skill `/bonds`**, zéro daemon (des scripts Node sans IA sont OK) |
| 3 | Curation | **Deux étages** : `core/` (30-40 assets injectables) + `annexe/` (le reste, consultable, jamais injecté sans demande) |
| 4 | Veille | **Collecteurs Node locaux** (Planificateur Windows, pas d'IA) + **triage en session** via `/bonds veille` |
| 5 | Pioche | **Skill global** `~/.claude/skills/bonds` + commande **`/bonds equip`** (rien sans validation) |
| 6 | Copie/lien | **Copie + `bonds-lock.json`** avec hash et source (modèle `RankForge/skills-lock.json`) |
| 7 | Pas-IA | Les trois définitions (**visuel, texte, code + git**) + **checklist bloquante** `/bonds audit` |
| 8 | Doctrine design | **taste-skill + DESIGN.md en amont, Impeccable en aval**, react-design-craft fusionné comme règles de craft |
| 9-10 | Sources / budget | **Sans clé uniquement, zéro euro** (registres, GitHub, HN, Atom, npm, RSS) ; pas de X, Reddit, Bluesky pour l'instant |
| 11 | Livrable veille | **File de candidats dans BONDS**, validation humaine, jamais d'installation automatique |
| 13 | Catégories | **Web d'abord** (vitrine premium + SaaS/web app), autres profils ajoutés au fil de l'eau |
| 14 | Git | **Dépôt git privé** ; secrets dans `.env` git-ignoré |
| 15 | Langue | **Français** pour ce que BONDS écrit, **anglais conservé** pour l'importé (fiche FR dans le manifeste) |
| 16 | Portée | BONDS écrit **skills + agents + MCP + CLAUDE.md standard par catégorie**. Pas de preset hooks/permissions, pas de réécriture de `~/.claude/CLAUDE.md` (seul le skill `/bonds` est global) |
| 17 | Dépendances | **Node/npx + Python stdlib toléré** (img2threejs, scripts Hermes), toujours zéro dépendance native |
| 18 | Admission | **Lecture du README suffit**, statut `non-testé` assumé ; `vérifié` = a tourné dans un vrai projet ici |
| 19 | Awesome design | **Les deux** : `VoltAgent/awesome-design-md` (références) + `bergside/awesome-design-skills` (skills prêts) |
| 20 | Accès | **Aucun** pour l'instant : veille 100 % anonyme (PAT GitHub plus tard si la limite gêne) |

Contraintes machine à respecter partout : Windows 11 + OneDrive, Node 24, npx uniquement, Python 3.10/3.14
présents, pas de rafales d'outils en parallèle, tout sur l'abonnement Claude Code (pas de clé API).

## Architecture cible

```
BONDS/
├── README.md                      # FR : c'est quoi, comment s'en servir
├── CLAUDE.md                      # règles pour les sessions qui travaillent DANS BONDS
├── package.json                   # scripts npm, deps pures JS (yaml, rss-parser, fast-xml-parser)
├── .gitignore  .env.example       # .env, veille/state.json hors git ? (non : versionné, voir veille)
├── bonds.manifest.json            # GÉNÉRÉ — index de tous les assets
├── core/
│   ├── skills/<id>/SKILL.md…      # 30-40 skills injectables
│   ├── agents/<id>.md
│   ├── mcp/servers.json           # catalogue MCP, npx only, secrets = ${VAR}, statut par serveur
│   ├── design-md/                 # DESIGN.md de référence (awesome-design-md, awesome-design-skills)
│   ├── templates/CLAUDE.base.md, CLAUDE.vitrine-premium.md, CLAUDE.saas-webapp.md
│   └── loadouts/base.json, vitrine-premium.json, saas-webapp.json
├── annexe/
│   ├── skills/                    # hermes-* (123), ecc-* , everything-claude-code (271), ruflo, superpowers non retenus…
│   └── agents/                    # everything-claude-code (60), ruflo, agents Second non retenus
├── veille/
│   ├── sources/*.mjs              # un collecteur par source, export collect(sinceISO) → Item[]
│   ├── run.mjs                    # orchestre, normalise, dédup (sha1 url), écrit candidats/
│   ├── state.json                 # curseurs par source (versionné : historique utile)
│   ├── seen.json                  # hashes déjà vus
│   ├── candidats/<date>-<slug>.json
│   └── rejets.json                # refus de Hugo, ne jamais reproposer
├── scripts/
│   ├── import-second.mjs          # migration one-shot depuis ~/.second + Second/.claude
│   ├── build-manifest.mjs         # core/ + annexe/ → bonds.manifest.json
│   ├── equip.mjs                  # analyse projet → loadout → copie + bonds-lock.json (appelé par le skill)
│   ├── audit.mjs                  # partie déterministe de /bonds audit (grep AI-isms, README, commits)
│   └── doctor.mjs                 # santé de BONDS (manifeste à jour, secrets, Windows, tâche planifiée)
├── skill/bonds/SKILL.md           # le skill /bonds (source) → installé dans ~/.claude/skills/bonds
└── docs/
    ├── adr/0001-cadrage.md        # ce plan, en ADR
    ├── ADMISSION.md               # protocole d'admission core/annexe
    ├── PAS-IA.md                  # la checklist bloquante
    └── VEILLE.md                  # sources, cadence, comment trier
```

### Manifeste (`bonds.manifest.json`, généré, jamais édité à la main)

Une entrée par asset : `id`, `type` (skill|agent|mcp|design-md|cli), `tier` (core|annexe), `source`
(repo/URL ou `second:<chemin>`), `sourceType`, `hash` (sha1 du contenu), `licence`, `langue`,
`statut` (vérifié|non-testé|incompatible), `plateformes`, `runtime` (node|python-stdlib|markdown),
`tags`, `categories` (vitrine-premium|saas-webapp|base), `resume_fr` (une phrase), `importe_le`,
`derniere_verif`. Le frontmatter des SKILL.md/agents reste la source de vérité ; parser YAML réel
(paquet `yaml`, pur JS) pour ne pas reproduire le bug de `packages/core/src/agents/loader.ts` qui
casse sur `tools: ["Read","Write"]`.

### Loadouts

- **`base`** (tout projet web) : skills `writing-plans`, `executing-plans`, `systematic-debugging`,
  `test-driven-development`, `verification-before-completion`, `brainstorming`, `ecc-coding-standards`,
  `token-economy` (Poliguide), `hermes-humanizer` (texte pas-IA) ; agent `qa-test-expert` ; MCP
  `context7`, `sequential-thinking`, `memory`, `git` ; `CLAUDE.base.md`.
- **`vitrine-premium`** = base + `taste-skill` (design-taste-frontend, redesign-existing-projects,
  image-to-code), `impeccable`, `react-design-craft` (fusionné), `ui-ux-pro-max`, creative-web
  (`creative-direction`, `luxury-design-system`, `immersive-landing-page`, `scroll-storytelling`,
  `scroll-cinema`, `webgl-hero`, `threejs-r3f-scene`, `interaction-lab`, `image-transformation-lab`,
  `motion-audit`, `visual-performance-optimizer`, `awwwards-redesign`), `img2threejs`, `playwright-cli`,
  `design-md/` ; agents `design-craft-expert`, `creative-director`, `motion-designer`, `threejs-engineer`,
  `frontend-architect`, `visual-qa`, `performance-engineer` ; MCP + `chrome-devtools` (Lighthouse),
  `figma` (conditionnel) ; `CLAUDE.vitrine-premium.md`.
- **`saas-webapp`** = base + `taste-skill`, `impeccable`, `react-design-craft`, `ecc-frontend-patterns`,
  `ecc-backend-patterns`, `ecc-security-review`, `supabase` + `supabase-postgres-best-practices`
  (RankForge), `playwright-cli` ; agents `design-craft-expert`, `backend-expert`, `api-expert`,
  `database-expert`, `security-expert`, `code-reviewer` (ECC) ; `CLAUDE.saas-webapp.md`.

Cap : 4-5 agents par loadout (note Hugo « ne pas tout injecter »), reprise de la règle de
`provisioner.ts` où `design-craft-expert` survit toujours au cap sur un projet front.

### Pipeline design (pas-IA visuel)

1. `/bonds equip` propose une graine : un `DESIGN.md` de `core/design-md/` ou `taste-skill` seul.
2. Direction : `taste-skill` (design-taste-frontend) + `creative-direction` → un mot de ton, palette non
   conventionnelle, typographie (règles de `react-design-craft` conservées comme « craft »).
3. Exécution/vérification : `/impeccable shape` → `craft` → `audit` / `critique` (61 détecteurs).
4. Preuve : `playwright-cli` screenshots desktop/tablette/mobile + `chrome-devtools` Lighthouse.

### `/bonds audit` (checklist bloquante, `docs/PAS-IA.md`)

- **Visuel** : Impeccable `/audit` propre ; zéro Lorem Ipsum ; pas de hero dégradé générique ni look
  shadcn par défaut ; un point focal par écran ; états vides/erreur/chargement designés.
- **Texte** : passe `hermes-humanizer` ; liste d'AI-isms FR/EN interdits (`audit.mjs` grep) ; textes réels.
- **Code + git** : pas de commentaires signature IA, pas de sur-abstraction, README sans emojis, commits
  granulaires et crédibles. ⚠️ Hugo a coché « pas de Co-Authored-By Claude » : cela contredit le
  comportement par défaut de Claude Code — à confirmer explicitement avant de l'écrire dans les
  templates CLAUDE.md.
- **Perf/a11y** (checklist Creative Web existante) : LCP < 2,5 s, CLS < 0,1, INP < 200 ms, contraste AA,
  `prefers-reduced-motion`.
- Le skill refuse de déclarer un projet « fini » tant qu'un critère échoue, sauf dérogation explicite.

### Veille (sans clé, zéro euro)

Collecteurs `veille/sources/` (tous vérifiés fonctionnels depuis cette machine le 2026-09-08) :
`mcp-registry.mjs` (`registry.modelcontextprotocol.io/v0/servers?updated_since=`),
`github-search.mjs` (topics `claude-skills`, `claude-code-skills`, `agent-skills`, `claude-plugin`,
`mcp-server`, `claude-design`, `created:>` ; 10 req/min anonyme → espacer), `github-trending.mjs`
(daily + weekly, parse HTML), `atom-feeds.mjs` (`releases.atom`/`commits.atom` de ~16 repos suivis :
anthropics/claude-code `feed.xml`, anthropics/skills, vercel-labs/skills, pbakaus/impeccable,
Leonxlnx/taste-skill, microsoft/playwright-cli, img2threejs, VoltAgent/awesome-design-md,
bergside/awesome-design-skills, hesreallyhim/awesome-claude-code, ComposioHQ/awesome-claude-skills,
VoltAgent/awesome-agent-skills, punkpeye/awesome-mcp-servers, obra/superpowers,
arabicapp/everything-claude-code, NousResearch/hermes-agent), `awesome-diff.mjs` (hash README +
nouveaux liens), `marketplaces.mjs` (diff `marketplace.json` officiel + community),
`hn.mjs` (Algolia `search_by_date`), `npm.mjs` (`keywords:mcp-server|claude-skill|agent-skill`),
`rss.mjs` (YouTube par chaîne, Rundown, TLDR bridge ; liste vide par défaut, Hugo l'alimente).

`run.mjs` : normalise en `{id, source, kind, url, title, author, publishedAt, stars, raw}`, dédup sur
`sha1(url)` via `seen.json`, ignore `rejets.json`, écrit un fichier par nouveauté dans `candidats/`,
avance `state.json`. 1 req/s par hôte max, User-Agent honnête. Planification : tâche Windows
quotidienne (`schtasks /Create … node veille/run.mjs`) + `npm run veille` manuel. Modèle : `linny006/mcp-servers-live`.

`/bonds veille` (en session) : lit `candidats/`, récupère le README (WebFetch, repli `r.jina.ai`),
classe (skill|MCP|agent|CLI|design), vérifie Windows / npx / Python-stdlib / licence, résume en une
phrase FR, présente par lots ; Hugo → **admettre** (core ou annexe, copie + entrée manifeste), **rejeter**
(→ `rejets.json`), **plus tard**. Jamais d'installation automatique.

## Étapes

### Phase 0 — Squelette
1. `git init` dans BONDS, `.gitignore` (`.env`, `node_modules`, `.playwright-cli/`), `.env.example` vide
   commenté, `package.json` (deps : `yaml`, `rss-parser`, `fast-xml-parser` ; scripts `manifest`,
   `equip`, `veille`, `doctor`), `README.md`, `CLAUDE.md`, `docs/adr/0001-cadrage.md` (ce plan).

### Phase 1 — Absorber le hub de Second
2. `scripts/import-second.mjs` (`--dry-run` d'abord) :
   - `~/.second/skills/*` (150) → `core/` pour la liste retenue ci-dessus, sinon `annexe/skills/`.
   - `Second/.claude/skills/creative-web/*` (14) → `core/skills/` ; `everything-claude-code/*` (271),
     ruflo, superpowers non retenus → `annexe/skills/`.
   - Agents : `Second/.claude/agents/*.md` retenus → `core/agents/` ; workers (10) récupérés depuis les
     `.md` déjà provisionnés dans `AngeXdetailing/.claude/agents/` + `Second/.claude/agents/design-craft-expert.md`
     (pas d'exécution du TS) ; `ecc/`, `everything-claude-code/`, `ruflo/` → `annexe/agents/`.
   - `~/.second/mcp/servers.json` → `core/mcp/servers.json` **sanitisé** : toute valeur d'env qui n'est pas
     `${VAR}` est remplacée par `${VAR}` ; `disabled`/`_note` convertis en `statut` + `note` ; chemins
     absolus vers Second remplacés par des placeholders `{{PROJECT_ROOT}}`.
   - Uniques à promouvoir : `Poliguide/.claude/skills/token-economy`, `RankForge/.agents/skills/supabase*`.
   - Skills dont le frontmatter `platforms` exclut Windows (~16, dont `hermes-watchers`, `hermes-searxng-search`)
     → `annexe/` avec `statut: incompatible`.
3. `scripts/build-manifest.mjs` → `bonds.manifest.json` ; `scripts/doctor.mjs` (manifeste à jour, aucun
   secret — grep `sk-ant`, `ghp_`, `token`, etc. — Windows, Python présent, tâche planifiée).

### Phase 2 — Acquérir les 5 outils et écrire les loadouts
4. `npx skills add Leonxlnx/taste-skill` (dans un dossier temporaire puis copie dans `core/skills/`) ;
   `pbakaus/impeccable` (clone, `dist/claude-code/.claude/*` → `core/skills/impeccable` + note
   d'installation projet `npx impeccable install`) ; `npm i -g @playwright/cli` puis
   `playwright-cli install --skills=claude` dans un temp → `core/skills/playwright-cli` ;
   `git clone img2threejs` → `core/skills/img2threejs` + **smoke test Windows** (`python forge/…`) →
   statut `vérifié` ou `non-testé` ; `awesome-design-md` + `awesome-design-skills` → `core/design-md/`
   (sélection, pas les 200 fichiers ; le reste en annexe/pointeur).
5. Fusion `react-design-craft` → règles de craft dans `core/templates/CLAUDE.vitrine-premium.md` et
   `CLAUDE.saas-webapp.md` ; le skill original reste en core pour compatibilité.
6. `core/loadouts/{base,vitrine-premium,saas-webapp}.json` ; `core/templates/CLAUDE.*.md` (9 règles d'or
   de Second, garde-fous, convention française, contraintes machine, pointeur `bonds-lock.json`,
   pipeline design, section pas-IA) ; `docs/PAS-IA.md`, `docs/ADMISSION.md`, `docs/VEILLE.md`.

### Phase 3 — Le skill `/bonds`
7. `skill/bonds/SKILL.md` avec sous-commandes `equip`, `update`, `audit`, `veille`, `status`, `doctor`.
   Chemin de BONDS résolu via `BONDS_HOME` (env) puis repli sur le chemin absolu Desktop.
8. `scripts/equip.mjs` : reprend `analyze()` de `provisioner.ts` (détection stack via package.json +
   marqueurs) ; choisit le loadout (ou l'argument) ; copie `core/` → `<proj>/.claude/skills|agents`,
   fusionne `.mcp.json` (sauvegarde `.bak` une seule fois, préservation), écrit `CLAUDE.md` si absent
   (sinon ajoute un bloc balisé `<!-- bonds:start -->`), écrit `bonds-lock.json`. Garde-fous repris
   d'ADR 0005 : cible = vrai projet, écritures confinées, jamais d'écrasement, jamais de suppression.
   `--update` compare les hashes du lock au manifeste et propose le diff.
9. Installation globale : copie `skill/bonds/` → `~/.claude/skills/bonds/` (script `npm run install-skill`).

### Phase 4 — Veille
10. `veille/sources/*.mjs`, `veille/run.mjs`, `state.json`, `seen.json`, `rejets.json` ; section
    `veille` du skill (triage) ; tâche planifiée Windows (`schtasks`, à valider par Hugo) ; premier
    passage manuel : les 5 outils cités deviennent les premières fiches admises (test du flux).

### Phase 5 — Validation de bout en bout
11. Projet jetable dans le scratchpad (`package.json` minimal Next + React) → `/bonds equip` →
    `/bonds audit` → `/bonds update`. Puis premier vrai usage sur un nouveau site.

### Hors périmètre (décidé) / à plus tard
- Repointer Second (`packages/core/src/paths.ts`) vers BONDS quand Hugo le relance ; les projets déjà
  équipés (`.mcp.json.bak`, `.claude/second/`) ne sont pas nettoyés.
- Preset hooks/permissions, réécriture de `~/.claude/CLAUDE.md`, réparation des entrées MCP globales
  cassées (sqlite → Terouva, obsidian → Documents, ruflo) : signalés, non traités.
- Profils bot/desktop/jeu/infoproduit : créés au premier besoin.
- Reddit, Bluesky, X, skills.sh API, Glama, Smithery : hors veille tant que « sans clé ».
- Licences : non bloquant en dépôt privé ; à instruire avant toute publication.

## Fichiers existants à réutiliser

- `Second/packages/core/src/provision/provisioner.ts` : `analyze()` (l. 48-86), garde-fous de `provision()` (l. 145-213).
- `Second/packages/core/src/provision/workers.ts` : contenu des 10 workers (via les `.md` provisionnés).
- `~/.second/mcp/servers.json`, `Second/.mcp.json`, `Second/docs/MCP_STACK.md` : catalogue + méthodologie d'évaluation.
- `Second/docs/CREATIVE_WEB_CHECKLIST.md`, `.claude/skills/react-design-craft/SKILL.md` : base de `PAS-IA.md`.
- `Second/CLAUDE.md` (règles d'or, garde-fous, méthode) : base de `CLAUDE.base.md`.
- `Second/packages/core/src/news/news.ts` : catégories et schéma d'item de veille.
- `RankForge/skills-lock.json` : schéma de `bonds-lock.json`.
- `ObidianVault/_Capacités de Second/04 - Playbook équiper un projet.md` : table d'injection par type.

## Vérification

1. `npm run manifest` puis `npm run doctor` : nombre d'entrées = dossiers présents ; aucun secret détecté ;
   aucun asset core avec `statut: incompatible`.
2. `node scripts/import-second.mjs --dry-run` : compte attendu ≈ 150 + 14 + ~45 skills, ~100 agents ; puis
   import réel ; `git status` propre après commit.
3. `node veille/run.mjs` deux fois de suite : 1er passage crée des candidats, 2e passage en crée 0 ;
   `state.json` avance ; aucune requête > 1/s par hôte (log).
4. Projet jetable : `/bonds equip` crée `.claude/skills`, `.claude/agents` (≤ 5), `.mcp.json`, `CLAUDE.md`,
   `bonds-lock.json` ; relance = idempotent (0 ajout) ; `claude mcp list` dans le projet liste les serveurs ;
   les skills apparaissent dans une nouvelle session.
5. `/bonds audit` sur le jetable rend un rapport avec au moins un blocage attendu (Lorem Ipsum planté exprès).
6. `~/.claude/skills/bonds` installé → `/bonds` visible dans une session ouverte sur un autre dossier.
7. `schtasks /Query /TN BONDS-veille` existe ; le lendemain, `candidats/` contient de nouveaux fichiers.
8. img2threejs : `python` sur un exemple du repo produit un `.ts` sous Windows → `statut: vérifié`, sinon `non-testé`.
