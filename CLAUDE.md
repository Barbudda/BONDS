# CLAUDE.md — Règles pour travailler DANS BONDS

> BONDS = l'armurerie : bibliothèque de skills, agents et MCP dans laquelle les projets piochent.
> Cadrage complet et décisions : `docs/adr/0001-cadrage.md`. Lis-le avant tout changement structurel.

## Ce qu'il faut savoir

- **Deux étages** : `core/` (réservoir injectable, sans plafond strict depuis le 2026-09-09) et `annexe/` (consultable, jamais injecté
  automatiquement). Promouvoir un asset = le déplacer et régénérer le manifeste, pas le dupliquer.
- **`bonds.manifest.json` est généré** par `npm run manifest`. Ne jamais l'éditer à la main. La source de
  vérité est le frontmatter des `SKILL.md` / agents `.md` + le sidecar `bonds.meta.json` (skills) ou
  `<id>.meta.json` (agents, design-md) qui porte ce que le frontmatter n'a pas : source, licence,
  statut (`vérifié` | `non-testé` | `incompatible`), catégories, résumé français, dates.
- **Helpers partagés** dans `scripts/lib/` (`paths.mjs`, `frontmatter.mjs`, `hash.mjs`, `fs.mjs`,
  `manifest.mjs`, `log.mjs`). Tout script les utilise ; on n'y recode pas un parseur de frontmatter.
- **Frontmatter** : parser YAML réel (`yaml`), jamais de regex maison (le loader de Second casse sur
  `tools: ["Read","Write"]`).
- **Secrets** : jamais dans le dépôt. `core/mcp/servers.json` n'accepte que des `${VAR}` en env ;
  `npm run doctor` échoue s'il détecte une valeur littérale.
- **Chemins** : toujours via `scripts/lib/paths.mjs` (`BONDS_HOME` surchargeable). Pas de chemin absolu
  Desktop codé en dur ailleurs.

- **Banque** (`banque/`, ADR 0002) : pièces de design et de motion à copier dans les sites, hors manifeste.
  Contrat dans `banque/CONVENTIONS.md`. Après ajout ou modification d'une pièce : `npm run banque` (registre généré,
  jamais à la main). Médias : recettes dans `banque/media/recettes.json`, rangement par `npm run banque-media`.

## Contraintes machine (héritées de Second, toujours vraies)

- Windows 11 + OneDrive : pas de dépendance native (node-gyp casse), pas de symlink ; `npx` uniquement
  (pas d'`uvx`/`pipx`/`bun`) ; Python 3.10/3.14 présents, **stdlib seulement** (pas de `pip`).
- **Petits lots séquentiels** : les longues rafales d'appels d'outils parallèles (surtout PowerShell)
  se télescopent et s'annulent sur cette machine. Préférer le Bash tool aux commandes PowerShell.
- Tout tourne sur l'abonnement Claude Code : aucun script n'appelle une API IA. L'intelligence est
  dans la session (skill `/bonds`), les scripts sont déterministes.

## Conventions

- **Français** pour tout ce que BONDS écrit (docs, templates, skill, messages des scripts, résumés du
  manifeste). Les assets importés gardent leur langue et ne sont pas réécrits.
- Scripts : ESM `.mjs`, Node ≥ 22, sans dépendance hors `package.json`. Chaque script accepte
  `--dry-run` quand il écrit hors de BONDS, et `--help`.
- Commits : messages en français, un sujet par commit, corps qui explique le pourquoi.
- Après avoir ajouté/déplacé un asset : `npm run manifest` puis `npm run doctor`, et les deux doivent passer.

## Garde-fous

- Ne jamais supprimer un asset de `annexe/` sans demande explicite (c'est la mémoire de ce qui a été évalué).
- `scripts/equip.mjs` n'écrit que dans `<projet>/.claude/`, `<projet>/.mcp.json`, `<projet>/CLAUDE.md`
  (bloc balisé) et `<projet>/bonds-lock.json`. Jamais d'écrasement, jamais de suppression, `.bak` une fois.
- Pas de `git push` ni d'action irréversible sans validation.
