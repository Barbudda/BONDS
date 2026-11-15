# BONDS — l'armurerie

BONDS est ma bibliothèque personnelle de **skills**, **agents** et **serveurs MCP** pour Claude Code.
Chaque projet pioche dedans au démarrage (`/bonds equip`) pour partir avec les bons outils, un
`CLAUDE.md` adapté à sa catégorie, et une checklist « pas l'air fait par une IA » qui bloque la
livraison tant qu'elle n'est pas passée. Une **veille** sans clé ni coût remplit une file de
candidats que je trie en session (`/bonds veille`).

BONDS succède au hub de Second (`~/.second`) : voir `docs/adr/0001-cadrage.md`.

## Démarrage

```bash
npm install                      # deps pures JS (yaml, rss-parser, fast-xml-parser)
npm run import-second -- --dry-run   # une seule fois : voir ce qui serait repris de Second
npm run import-second            # reprise réelle du hub
npm run manifest                 # régénère bonds.manifest.json (jamais à la main)
npm run doctor                   # santé : manifeste, secrets, Windows, tâche planifiée
npm run install-skill            # installe /bonds dans ~/.claude/skills (visible partout)
npm run banque                   # valide la banque et régénère sa galerie (banque/index.html)
npm run interface                # l'archipel : explorer BONDS et équiper les projets (http://127.0.0.1:4317)
```

Dans n'importe quel projet, dans une session Claude Code :

```
/bonds equip          # analyse la stack, propose un loadout, installe après validation
/bonds update         # compare bonds-lock.json au manifeste, propose le diff
/bonds audit          # checklist bloquante pas-IA (visuel, texte, code + git, perf/a11y)
/bonds veille         # trie les candidats de la veille : admettre / rejeter / plus tard
/bonds status         # ce qui est installé ici, ce qui est disponible
```

## Organisation

| Dossier | Rôle |
|---|---|
| `core/` | Les assets **injectables** : skills, agents, catalogue MCP, DESIGN.md de référence, templates `CLAUDE.md`, loadouts par catégorie |
| `banque/` | Les pièces de **design, motion et fonds** à copier dans les sites (thèmes, animations, composants, fonds procéduraux, médias générés) ; galerie `banque/index.html`, contrat `banque/CONVENTIONS.md` |
| `annexe/` | Tout le reste, consultable, **jamais injecté sans demande explicite** |
| `veille/` | Collecteurs Node (sans IA), file de candidats, état des curseurs, refus |
| `scripts/` | Import depuis Second, génération du manifeste, equip, audit, doctor |
| `skill/bonds/` | Source du skill `/bonds` (installé dans `~/.claude/skills/bonds`) |
| `docs/` | ADR, protocole d'admission, checklist pas-IA, retours de terrain, doc de la veille |
| `bonds.manifest.json` | Index **généré** de tous les assets (id, tier, source, hash, licence, statut…) |

## Règles

- **Deux étages.** `core/` est le réservoir injectable, sans plafond strict (décision du 2026-09-09) :
  BONDS y pioche par projet, puis `/skill-doctor` élague. Un asset entre au core après lecture de son README
  et décision explicite ; il passe `vérifié` seulement quand il a tourné dans un vrai projet ici.
- **Rien ne s'installe tout seul.** La veille propose, je décide.
- **Les projets rendent ce qu'ils apprennent.** Un piège qui a coûté du temps part dans
  `docs/RETOURS.md`, numéroté et daté. Ce qui se généralise monte ensuite dans `docs/PAS-IA.md`
  ou dans le template `CLAUDE.md` de la catégorie.
- **Aucun secret dans le dépôt.** Les clés vivent dans `.env` (git-ignoré) ; le catalogue MCP n'utilise que `${VAR}`.
- **Machine.** Windows 11 + OneDrive, Node ≥ 22, `npx` uniquement, Python stdlib toléré, jamais de dépendance native.
- **Langue.** Ce que BONDS écrit est en français ; les assets importés gardent leur langue.
