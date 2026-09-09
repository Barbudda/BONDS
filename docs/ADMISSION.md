# ADMISSION — protocole d'entrée dans core et annexe

> BONDS a deux étages. `core/` est **injecté** dans les projets par `/bonds equip` ; `annexe/` est
> **consultable**, jamais injecté sans demande explicite. Ce document dit comment un asset entre,
> change de statut, monte, redescend ou sort. Décision de cadrage : `docs/adr/0001-cadrage.md`
> (points 3, 17, 18).

## Qui décide

**Hugo, et lui seul**, en session, via `/bonds veille` (candidats de la veille) ou à la main. Les
scripts ne déplacent jamais un asset d'eux-mêmes ; la veille propose, elle n'installe rien.

## Ce qu'il faut pour entrer

La **lecture du README suffit**. On n'exige pas d'avoir fait tourner l'outil : l'asset entre avec
`statut: "non-testé"`, ce qui est assumé et visible dans le manifeste. À l'entrée on renseigne le
sidecar (`bonds.meta.json` pour un skill, `<id>.meta.json` pour un agent ou un design-md) :
`source`, `sourceType`, `licence`, `langue`, `runtime`, `plateformes`, `tags`, `categories`,
`resume_fr` (une phrase, en français, qui dit à quoi ça sert ici), `importe_le`.

Le frontmatter du `SKILL.md` ou de l'agent reste la source de vérité pour `name`, `description`,
`tools`, `platforms`, `license` : on ne le réécrit pas, on ne traduit pas l'asset.

## Critères d'exclusion (l'asset reste dehors, ou entre en annexe avec `incompatible`)

- **Dépendance native** (node-gyp, binaire compilé, `sharp`, `canvas`, `better-sqlite3`…) :
  casse sous Windows + OneDrive.
- **Pas Windows** : frontmatter `platforms` sans Windows, scripts shell obligatoires, chemins
  `/usr/…` codés en dur, `uvx` / `pipx` / `bun` imposés.
- **`pip` requis** : Python n'est toléré qu'en stdlib. Un `requirements.txt` non vide exclut.
- **Clé payante obligatoire** : un MCP ou un skill qui ne fait rien sans abonnement payant. Une
  clé gratuite optionnelle est acceptée, déclarée dans `bonds.secret` et lue via `${VAR}`.
- **Licence incompatible** ou absente sur un asset qu'on modifierait ou redistribuerait. En dépôt
  privé la licence n'est pas bloquante pour l'annexe ; elle l'est pour le core si elle interdit
  la copie dans un projet client.
- **Doublon** d'un asset déjà en core qui fait la même chose : il va en annexe, avec une `note`
  qui dit lequel est retenu et pourquoi.

## Core ou annexe ?

Entre en **core** ce qui a une place dans un loadout (`core/loadouts/*.json`) ou une catégorie
claire (`base`, `vitrine-premium`, `saas-webapp`). Tout le reste va en **annexe**, rangé par pack
(`hermes`, `superpowers`, `ecc`, `ruflo`, `second`, `autres`). L'annexe est la mémoire de ce qui a
été évalué : on n'en supprime rien sans demande explicite.

**Taille du core : pas de plafond strict** (décision d'Hugo du 2026-09-09 : « il faut un maximum de choses, BONDS piochera les plus adaptées pour chaque projet »). Le core est le réservoir ; c'est le projet équipé qui doit rester léger, via `/bonds equip` et `/skill-doctor`. Ancienne règle, gardée comme repère : Au-delà, chaque entrée doit en faire sortir une
autre. Un core gros n'est pas un core riche : c'est un `CLAUDE.md` que personne ne lit.

## Statuts

| Statut | Sens | Condition |
|---|---|---|
| `non-testé` | lu, jugé pertinent, jamais exécuté ici | statut d'entrée par défaut |
| `vérifié` | **a tourné dans un vrai projet sur cette machine** | `derniere_verif` = date ISO, `note` = « vérifié dans <projet> : <ce qui a été fait> » |
| `incompatible` | ne peut pas tourner ici (voir exclusions) | interdit en core ; `npm run doctor` le refuse |

Un asset passe `vérifié` seulement après usage réel, pas après une lecture attentive ni un test
dans un dossier jetable. Un skill purement Markdown se vérifie en constatant qu'il a été chargé et
suivi dans une session de projet ; un MCP en listant ses outils depuis le projet ; un script en le
faisant produire un résultat.

## Rétrogradation

Un asset **core** redescend en annexe quand : il n'est dans aucun loadout depuis deux révisions ;
un projet l'a trouvé nuisible (bruit, conflit avec un autre skill, tokens gaspillés) ; sa source
est morte ou a changé de licence ; ou le core dépasse 40 et qu'il est le moins utile. La `note`
du sidecar garde la raison et la date. Un asset `vérifié` qui casse après mise à jour de sa source
repasse `non-testé` jusqu'à nouvelle vérification.

## Ajouter à la main

1. Copier l'asset dans le bon dossier : skill → `core/skills/<nom>/SKILL.md` (ou
   `annexe/skills/<pack>/<nom>/`), agent → `core/agents/<nom>.md` (ou `annexe/agents/<pack>/`),
   design-md → `core/design-md/<slug>.md`, MCP → une entrée dans `core/mcp/servers.json`.
2. Écrire le sidecar à côté (`bonds.meta.json` ou `<nom>.meta.json`) avec les champs ci-dessus ;
   `resume_fr` obligatoire, `importe_le` à la date du jour.
3. `npm run manifest` puis `npm run doctor` : les deux doivent passer. Le manifeste ne s'édite
   jamais à la main.
4. Si l'asset doit être injecté, l'ajouter au loadout concerné dans `core/loadouts/` (l'ordre est
   une priorité) et relancer `npm run manifest`.
5. Commit en français : un asset par commit, le corps dit d'où il vient et pourquoi.

## Promouvoir ou rétrograder

- **Promouvoir** (annexe → core) : déplacer le dossier ou le fichier (pas le dupliquer), retirer
  le préfixe de pack de l'id, mettre à jour le sidecar (`categories`, `note`), l'ajouter à un
  loadout, `npm run manifest`, `npm run doctor`. Vérifier que le core reste sous 40.
- **Rétrograder** (core → annexe) : le retirer de tous les loadouts, déplacer sous le pack
  d'origine (`second` ou `autres` s'il n'en a pas), noter la raison dans `note`,
  `npm run manifest`, `npm run doctor`. Les projets déjà équipés le gardent jusqu'à leur prochain
  `/bonds update`, qui signalera l'écart.
- **Sortir de l'annexe** : uniquement sur demande explicite d'Hugo ; l'URL va alors dans
  `veille/rejets.json` pour que la veille ne le repropose pas.
