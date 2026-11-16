# La galaxie — interface locale de BONDS

```bash
npm run interface                 # http://127.0.0.1:4317
npm run interface -- --port=4400  # autre port
```

Un serveur `node:http` sans dépendance, lié à `127.0.0.1`, et une page en vanilla JS (canvas 2D).
Chaque asset est un point d'une galaxie qui tourne lentement (disque incliné et dôme sous le
curseur, idée reprise du hero de Septune), dans un ciel à BONDS : nuit violette, nébuleuses
aubergine et sarcelle, cœur cuivré, ambre pour l'attention.

| Où | Quoi |
|---|---|
| Cœur | le bulbe ; autour, un anneau de loadouts et de pôles |
| Second anneau | les projets du Bureau ; ambre = en retard sur BONDS |
| Un bras par famille, sa couleur, sa nébuleuse | skills (les plus installés près du cœur), banque, agents, MCP, design |
| Halo lointain | l'annexe, consultable, jamais injectée |

Le parcours :

1. **La galaxie** : chaque partie porte son nom ; survol d'un point = son nom.
2. **Une partie** : un clic sur un point ou sur un nom plonge vers ce bras, puis l'ouvre en cases
   (une par asset : nom, statut, résumé, catégories, source, licence, usage), filtrables ; le
   point cliqué a sa case encadrée.
3. **Une fiche** : une case ouvre la fiche (asset, pièce avec démo et panier, projet avec ses
   actions, loadout avec le chantier de composition).
4. **Retour** : « Galaxie », ou `Échap` qui remonte d'un niveau.

La rotation s'arrête sous le curseur, chaque point est choisi au plus proche et les noms laissent
passer la souris : tous les points sont cliquables, aucun n'est masqué. `/` cherche partout et va
droit à la fiche. `?test` dans l'URL expose `window.__galaxie` pour vérifier qu'aucun point n'est
inatteignable ni recouvert.

## Ce qu'elle lit

Uniquement des fichiers existants, jamais édités par elle : `bonds.manifest.json`,
`banque/registre.json`, `core/loadouts/`, `core/poles/`, `core/mcp/servers.json` et les
`bonds-lock.json` des dossiers situés un niveau sous le Bureau. Les fonctions de détection,
de résolution d'héritage et de plan sont celles de `scripts/equip.mjs`, importées telles quelles :
l'interface et le script ne peuvent pas diverger.

Les PNG de la banque (2048 px) sont réduits à la volée pour les fiches (`interface/lib/png.mjs`, décodeur et encodeur en pur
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

Chaque fiche de projet et le chantier donnent aussi les commandes à copier (à lancer depuis BONDS) et un bloc à coller dans la
session Claude Code du projet, qui passe par `/bonds` et ses validations.

## Confier à Claude (ADR 0004)

La fiche de chaque projet a un champ « Confier à Claude », et le menu ouvre la fiche « Missions »
(`#/pilote`) avec le formulaire de nouveau projet. Chaque envoi s'ajoute à la file
`pilotage/demandes.json` (git-ignorée) par `POST /api/pilote` (en-tête `X-Bonds` exigé, projet du
Bureau ou nom de nouveau dossier libre) ; une mission en attente s'annule au même endroit. La page ne
lance rien : `/bonds pilote`, dans une session ouverte sur BONDS, montre la file, demande l'accord et
ouvre une session par mission.
