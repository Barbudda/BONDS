# ADR 0004 — Claude pilote les sessions, Hugo choisit dans la galaxie

- **Statut** : Accepté
- **Date** : 2026-11-16
- **Contexte** : Hugo veut que Claude prompte à sa place sur les prochains projets : qu'il pose
  lui-même dans chaque projet les prompts, les recommandations et les dossiers, et qu'il ouvre les
  sessions. Hugo garde le choix des projets et de ce qu'on y fait. Maillon (ADR 0003) vient en plus,
  pour ce qui doit tourner sans session ouverte.

## Décisions

1. **La file des missions** : `pilotage/demandes.json` (git-ignoré, état local). La galaxie y ajoute
   ce qu'Hugo choisit : une mission sur un projet du Bureau (fiche du projet) ou un nouveau projet
   (menu « Confier à Claude », `#/pilote`). Elle n'y lance rien.
2. **`/bonds pilote`** : dans une session ouverte sur BONDS, Claude montre la file, **demande l'accord
   dans le chat**, puis pour chaque mission : `scripts/pilote.mjs preparer` (dossier d'un nouveau
   projet, dépôt de la mission), `pilote.mjs prompt` (rendu de `core/templates/PROMPT.mission.md`
   ou `PROMPT.lancement.md`), ouverture d'une session dans le dossier du projet, `marquer lancee`.
   La file dit ce qu'Hugo veut, pas qu'il l'autorise maintenant : l'accord se donne dans le chat.
3. **La boîte aux lettres** : `<projet>/.claude/a-faire.md`. BONDS et Maillon y déposent ce qui
   arrive hors session (`pilote.mjs deposer`, idempotent sur la section « À faire »). Tous les
   templates `CLAUDE.*.md` disent à la session de la lire en premier et de déplacer sous « Fait » ce
   qu'elle a traité. C'est le lien entre Maillon, qui produit, et la session, qui reprend.
4. **Deux scripts déterministes pour Maillon** : `surveiller-sites.mjs` (parcours du skill
   `verif-site-en-ligne` sur chaque site déclaré dans `<projet>/.claude/site.json`, seuls les
   problèmes nouveaux sont déposés, mémoire dans `pilotage/surveillance.json`) et
   `journal-projets.mjs` (commits, non-commité et entrées en attente des projets équipés qui ont
   bougé). Les workflows qui les planifient vivent chez Maillon (`exemples/bonds/surveillance-sites.json`,
   `journal-projets.json`, générés par `generer.mjs`), lancés par le nœud `maillon.script`.

5. **Passation par le vault (2026-12-10)** : `/clear` entre deux gros chantiers pour économiser les
   tokens ; la mémoire d'un projet vit dans `ObidianVault/<projet>/` (`P.vault`). `scripts/vault.mjs`
   retrouve son dossier (accents et tirets ignorés) et crée les notes dont le rôle manque (Index,
   Architecture, État & Roadmap, Build, run & pièges, Journal), au format de la charte du vault, sans
   jamais écraser. `equip` écrit son chemin dans le bloc CLAUDE.md (`{{VAULT}}`), `pilote preparer`
   le prépare, et les prompts de départ ouvrent et ferment chaque chantier sur « État & Roadmap ».
   Le vault dit où en est la session ; `.claude/a-faire.md` reçoit ce qui vient de l'extérieur.

## Conséquences

- Les écritures restent dans le périmètre d'`equip` : `.claude/` du projet, plus le dossier d'un
  nouveau projet créé sur le Bureau à la demande d'Hugo.
- Aucun script de BONDS n'appelle d'IA ni ne tourne en résident (ADR 0001 tient) ; c'est la session
  qui ouvre les sessions, et Maillon qui planifie.
- `surveiller-sites` ne surveille rien tant qu'aucun projet n'a de `.claude/site.json` : le prompt
  de lancement demande à la session de l'écrire dès que le site a une adresse publique.
