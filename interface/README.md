# L'archipel — interface locale de BONDS

```bash
npm run interface                 # http://127.0.0.1:4317
npm run interface -- --port=4400  # autre port
```

Un serveur `node:http` sans dépendance, lié à `127.0.0.1`, et une page en vanilla JS. Chaque famille
de BONDS est une île flottante (les PNG de `banque/media/iles-flottantes/`) dans un ciel de nuit
(`banque/media/ciels/`, `banque/media/cinemagraphes/mer-nuages-nuit-anime.mp4`) :

| Île | Ce qu'on y trouve |
|---|---|
| Skills (cristaux) | skills et CLI du core, filtres statut / catégorie, tri par usage |
| Agents (temple), MCP (pins), Design-md (serre) | le reste du core |
| Annexe (rochers dans la brume) | les 800+ assets consultables, jamais injectés |
| Banque (cascade) | les pièces, avec démo en direct dans chaque vitrine visible, et le panier |
| Loadouts (arche) | le chantier : loadout + pôles + cible, aperçu de ce qu'equip installera |
| Ports (phare) | les projets du Bureau, leur lock comparé au manifeste comme `equip --update` |

`/` ouvre la boussole (recherche dans tout), `Échap` ferme la fiche puis l'île.

## Ce qu'elle lit

Uniquement des fichiers existants, jamais édités par elle : `bonds.manifest.json`,
`banque/registre.json`, `core/loadouts/`, `core/poles/`, `core/mcp/servers.json` et les
`bonds-lock.json` des dossiers situés un niveau sous le Bureau. Les fonctions de détection,
de résolution d'héritage et de plan sont celles de `scripts/equip.mjs`, importées telles quelles :
l'interface et le script ne peuvent pas diverger.

Les PNG de 2048 px sont réduits à la volée (`interface/lib/png.mjs`, décodeur et encodeur en pur
Node) et mis en cache dans `interface/.cache/`, git-ignoré.

## Ce qu'elle lance

Une liste blanche fermée (`interface/lib/commandes.mjs`), exécutée avec `node`, sans shell :

| Action | Script | Écrit ? |
|---|---|---|
| Essai à blanc d'un loadout / pôle | `equip --dry-run`, `equip --pole=<id> --dry-run` | non |
| Équiper | `equip --yes`, puis chaque pôle, puis `inventaire` | oui, dans le projet |
| Vérifier un projet | `equip --update` | non |
| Mettre à jour | `equip --update --force` | oui, dans le projet |
| Audit pas-IA | `audit` | non |
| Banque : essai / emporter | `banque-composer --dry-run` / sans | oui pour emporter |
| En-tête | `build-manifest`, `banque`, `doctor` | fichiers générés de BONDS |

Toute écriture dans un projet ouvre une confirmation où il faut taper le nom du projet ; le serveur
revérifie ce nom. Le projet doit être un dossier trouvé sur le Bureau, le loadout, le pôle et les
pièces doivent exister, le sous-dossier de la banque est un chemin relatif simple. Une seule commande
tourne à la fois. Le serveur refuse tout autre hôte que `127.0.0.1` / `localhost` et toute requête
d'exécution sans l'en-tête `X-Bonds`.

Chaque île donne aussi les commandes à copier (à lancer depuis BONDS) et un bloc à coller dans la
session Claude Code du projet, qui passe par `/bonds` et ses validations.
