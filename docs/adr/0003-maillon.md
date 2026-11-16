# ADR 0003 — Maillon, outil à part derrière la porte de BONDS

- **Statut** : Accepté
- **Date** : 2026-11-16
- **Contexte** : Hugo a fait construire Maillon, un moteur de workflows par nœuds (clean-room d'n8n)
  dont les nœuds IA passent par `claude -p` sur son abonnement. Il veut une seule porte d'entrée :
  une interface, une connexion. BONDS est cette porte.

## Le problème

Maillon contredit volontairement deux principes de l'ADR 0001 : il peut tourner en résident
(`maillon serve` : API, éditeur, planificateur) et ses nœuds appellent Claude. L'absorber dans BONDS
casserait le cadrage ; le laisser à côté sans lien obligerait Hugo à jongler entre deux outils.

## Décisions

1. **Maillon est admis comme outil à part.** Son code et ses données restent hors de BONDS. BONDS ne
   le copie pas, ne le versionne pas et ne lance pas son résident tout seul.
2. **Les règles de l'ADR 0001 restent vraies pour `scripts/` de BONDS** : zéro démon, aucun appel IA,
   scripts déterministes. Elles ne s'appliquent pas au moteur de Maillon, qui a ses propres ADR.
3. **Localisation** : la variable d'environnement `MAILLON_HOME` (dossier de Maillon), avec le repli
   `~/.claude/skills/maillon/maillon.home.txt`. Aucun chemin de Maillon n'est écrit en dur dans BONDS.
   Le catalogue MCP l'utilise telle quelle (`${MAILLON_HOME}/bin/maillon.mjs`) : Claude Code la
   développe dans les `args` d'un `.mcp.json`.
4. **Données hors OneDrive** : Maillon écrit dans `MAILLON_DATA` (par défaut `%LOCALAPPDATA%\Maillon`),
   jamais dans BONDS ni sous OneDrive.
5. **Trois points de contact, tous côté BONDS** :
   - le serveur MCP `maillon` et le skill `maillon` (statut `non-testé`) dans le loadout `base`, pour
     que `/bonds equip` les pose partout ;
   - la sous-commande `/bonds flow` du skill `/bonds` (essai, montrer, demander, `--yes`) ;
   - le bras « Automatisations » de l'archipel (`interface/`), qui lit l'API locale de Maillon sur
     `127.0.0.1` (port `MAILLON_PORT`, défaut 5679, jeton `MAILLON_DATA/jeton-api`) en lecture seule et
     ouvre son éditeur. L'archipel ne démarre pas Maillon : s'il ne répond pas, il affiche la commande.

## Conséquences

- BONDS marche sans Maillon : aucune autre sous-commande ni aucun script n'en dépend.
- Le loadout `base` gagne huit outils MCP. Choix assumé d'Hugo (une connexion partout) ; à retirer d'un
  projet par élagage si le contexte coûte trop.
- Le skill passe `vérifié` après un vrai passage dans un projet (`run --dry-run` puis `--yes`).
