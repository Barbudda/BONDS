# VEILLE — découvrir les nouveaux outils sans clé ni coût

La veille de BONDS est **déterministe** : des collecteurs Node (`veille/sources/*.mjs`) interrogent des
sources publiques, `veille/run.mjs` normalise, dédoublonne et dépose une fiche par nouveauté dans
`veille/candidats/`. Aucun appel IA, aucune clé, aucun compte. Le **tri** se fait en session avec
`/bonds veille` : c'est Hugo qui admet, rejette ou reporte. **Rien ne s'installe tout seul.**

## Sources (état au 2026-09-09, toutes vérifiées depuis cette machine)

| id | Ce qu'elle regarde | Auth | Limite | Remarques |
|---|---|---|---|---|
| `mcp-registry` | Registre MCP officiel, `updated_since` + curseur | aucune | large | La meilleure source MCP : polling incrémental natif |
| `github-search` | Dépôts récents par topic (`claude-skills`, `agent-skills`, `mcp-server`, `claude-plugin`, `claude-design`, `claude-code`…) | aucune (`GITHUB_TOKEN` optionnel) | 10 req/min anonyme, 30 avec token | 7 s entre requêtes |
| `github-trending` | `github.com/trending` daily + weekly, filtré par mots-clés | aucune | page HTML | Aujourd'hui dominé par des dépôts de skills |
| `atom-feeds` | `releases.atom` des ~16 dépôts suivis (`REPOS` dans `atom-feeds.mjs`) + changelog Claude Code + `commits.atom` des listes awesome | aucune | aucune | Éditer `REPOS` pour suivre un dépôt de plus |
| `awesome-diff` | Nouveaux liens GitHub dans le README des listes awesome (`awesome: true` dans `REPOS`) | aucune | aucune | Premier passage = base mémorisée, aucun candidat émis (sinon des milliers) |
| `marketplaces` | `marketplace.json` des marketplaces Claude Code officielle et communautaire | aucune | aucune | Diff des noms de plugins entre deux passages ; premier passage = base mémorisée, rien d'émis |
| `hn` | Hacker News (API Algolia `search_by_date`) sur « claude skill », « claude code », « mcp server », « agent skills », « design skill » | aucune | ~10 000 req/h | |
| `npm` | Paquets récents par mot-clé (`mcp-server`, `claude-skill`, `agent-skill`, `claude-code`) | aucune | aucune | |
| `rss` | Newsletters (The Rundown AI, TLDR via bridge) et chaînes YouTube (`FEEDS` dans `rss.mjs`, liste YouTube vide par défaut) | aucune | aucune | Format YouTube : `https://www.youtube.com/feeds/videos.xml?channel_id=…` |
| `best-skills` | Classement quotidien `trending-7d.csv` de LinklyAI/best-skills (skills.sh + ClawHub + GitHub, CC BY 4.0) | aucune | aucune | Seules les entrées du top 100 à ≥ 200 installations/semaine jamais vues sont proposées |

Écartées volontairement (décision ADR 0001, « sans clé, zéro euro ») : X/Twitter (API payante, Nitter
fermé le 25 août 2026), Reddit (`.json` bloqué depuis mai 2026, OAuth requis), Bluesky (compte requis
pour la recherche), skills.sh (token OIDC Vercel), Glama, Smithery, Discord. Elles peuvent revenir
plus tard : un collecteur = un fichier.

## Fonctionnement de `run.mjs`

```bash
npm run veille                         # passage complet
node veille/run.mjs --only=hn,npm      # certains collecteurs seulement
node veille/run.mjs --since=2026-09-01 # forcer la date de départ
node veille/run.mjs --dry-run --limit=3
node veille/run.mjs --rescore          # recalcule le score des candidats existants
```

1. Charge `state.json` (curseurs et dernier passage par collecteur), `seen.json` (hashes déjà vus),
   `rejets.json` (refus d'Hugo : ids et URLs, jamais reproposés).
2. Exécute les collecteurs **l'un après l'autre** (pas de rafale parallèle), 1 requête/s par hôte,
   User-Agent honnête `BONDS-veille/0.1 (+personal tech watch; contact: …)`, délai 20 s, une relance sur
   erreur transitoire. Une source qui échoue ne bloque pas les autres : l'erreur est comptée et affichée.
3. Sans `--since`, chaque collecteur repart de son dernier passage (7 jours au premier passage, calibré pour une veille quotidienne).
4. Chaque nouveauté (hash SHA-1 de l'URL inconnu de `seen.json` et de `rejets.json`) devient
   `veille/candidats/<AAAA-MM-JJ>-<slug>.json` :

```json
{ "id": "<sha1(url)>", "source": "hn", "kind": "skill|mcp|agent|cli|design|plugin|inconnu",
  "url": "…", "title": "…", "author": "…", "publishedAt": "…", "stars": null, "score": 4,
  "description": "…", "raw": {}, "collecteLe": "<ISO>", "statut": "nouveau" }
```

5. Attribue un **score** déterministe (sources suivies et étoiles : +, mots-clés du périmètre web premium /
   design / outillage Claude Code : +, bruit métier (CRM, finance, santé…) et inconnu sans mot-clé : −).
   Le score ne filtre jamais : il ordonne le triage. `--rescore` le recalcule après un changement des
   règles (fonction `scoreItem` dans `run.mjs`).
6. Met à jour `state.json` et `seen.json`, affiche un tableau récupérés / nouveaux / erreurs.

Ces fichiers sont **versionnés** : l'historique git de `candidats/` et de `rejets.json` est la mémoire
de ce qui a été vu et décidé.

## Tri en session : `/bonds veille`

Le skill lit les candidats `"statut": "nouveau"` par lots de 10 (score décroissant, filtre par `kind`
à la demande, « rejeter tout le lot » possible), récupère le README (WebFetch, repli
`r.jina.ai`), classe, vérifie la compatibilité machine (Windows, `npx`, Python stdlib, licence), résume
en une phrase française, puis pose la question par candidat : **admettre-core**, **admettre-annexe**,
**rejeter**, **plus tard**. Admettre = copie dans `core/` ou `annexe/autres/` + sidecar + `npm run manifest`.
Rejeter = ajout à `rejets.json`. Voir `docs/ADMISSION.md` pour les critères.

## Planification (Windows)

La veille tourne quand le PC est allumé. Tâche quotidienne à 9 h (à créer **une fois**, avec l'accord
d'Hugo ; `npm run doctor` signale son absence) :

```powershell
schtasks /Create /SC DAILY /ST 09:00 /TN BONDS-veille /F /TR "\"C:\Program Files\nodejs\node.exe\" \"C:\Users\hugo8\OneDrive\Desktop\BONDS\veille\run.mjs\""
```

Vérifier : `schtasks /Query /TN BONDS-veille`. Supprimer : `schtasks /Delete /TN BONDS-veille /F`.
Le chemin de `node.exe` s'obtient avec `where.exe node`. Les guillemets internes échappés (`\"`) sont
obligatoires à cause de l'espace dans `Program Files`.

## Ajouter une source

Créer `veille/sources/<id>.mjs` qui exporte `id`, `label_fr` et `async collect(ctx)` avec
`ctx = { since, state, fetchJson, fetchText, log }`, et renvoie des éléments
`{ url, title, author, publishedAt, stars, description, kind, raw }`. `run.mjs` découvre les collecteurs
automatiquement. Utiliser `ctx.state` pour un curseur (jamais de fichier à part), respecter le
`fetch*` fourni (cadence, User-Agent, délai) et ne rien écrire sur disque.

## Règles

- Ne stocker que des URL, titres, auteurs, dates et courts extraits ; jamais de contenu intégral, jamais
  de republication.
- Respecter `robots.txt`, 1 requête/s par hôte, User-Agent identifiable.
- Jamais d'automatisation d'un compte personnel (X, Discord, Reddit) : bannissement et violation des
  conditions d'utilisation.
- Les clés éventuelles (`GITHUB_TOKEN`) vivent dans `.env`, git-ignoré.
