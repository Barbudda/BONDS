---
name: playbook-claude-code
description: "Le recueil de 168 conseils d'usage de Claude Code tirés des fils de Boris Cherny, rangés par thème : exécution en parallèle, mode plan, CLAUDE.md, commandes, sous-agents, hooks, permissions, MCP, modèle et effort, vérification, sessions longues, rédaction de consignes, mode sans interface, revue de code, coût. À consulter quand une session patine, quand on se demande comment découper un chantier entre plusieurs Claude, comment écrire un CLAUDE.md qui tient, ou comment vérifier un rendu sans y passer la journée. Ne contient aucune règle de design ni de code métier."
version: 1.0.0
license: MIT
metadata:
  auteur: SKZL-AI, d'après les fils de @bcherny
  tags: claude-code methode outillage productivite
---

# Playbook Claude Code

Un recueil de **168 conseils** sur l'usage de Claude Code, rangés en 17 thèmes, chacun daté et
relié au fil d'origine de [@bcherny](https://x.com/bcherny), qui a créé l'outil. Importé depuis
[SKZL-AI/boris-cherny-claude-code-playbook](https://github.com/SKZL-AI/boris-cherny-claude-code-playbook)
le 2026-11-11, sous licence MIT.

**Ce skill n'invente rien.** Il range une source et dit comment s'en servir. Le contenu vit dans
`references/`, en anglais, tel qu'il a été publié.

## Où chercher, selon la question

| La question | Le thème |
|---|---|
| « Comment découper ce chantier entre plusieurs sessions ? » | 01 Parallel Execution, 05 Subagents |
| « La session part dans tous les sens » | 02 Plan Mode, 12 Prompting & Specs |
| « Mon CLAUDE.md n'est pas suivi » | 03 CLAUDE.md, 13 Customization |
| « Je retape la même consigne dix fois » | 04 Slash Commands, 06 Hooks |
| « Comment savoir si le travail est vraiment fait ? » | 10 Verification, 15 Code Review |
| « La session est trop longue, elle perd le fil » | 11 Long-Running & Recaps |
| « Quel modèle, quel effort, pour quoi ? » | 09 Model & Effort, 16 Cost / ROI |
| « Comment l'automatiser sans interface ? » | 14 Headless / SDK |
| « Dois-je passer les permissions ? » | 07 Permissions & Safety |

Les fichiers :

- `references/TIPS.md` : la source de vérité, un conseil par bloc, avec difficulté, date, auteur
  et lien. C'est le fichier à lire.
- `references/IMPLEMENTATION-GUIDE.md` : comment mettre en place les conseils qui demandent une
  configuration (hooks, commandes, sous-agents).
- `references/routines/` : trois routines d'entretien du recueil lui-même, dont `daily-scan.md`,
  qui va chercher les nouveaux conseils publiés.
- `references/tips-schema.json` : le schéma d'un conseil, utile pour en ajouter proprement.

## Ce qu'il faut savoir avant de l'appliquer

**Le recueil décrit la machine de son auteur, pas la tienne.** Trois écarts à garder en tête sur
cette machine, et ils reviennent souvent dans les conseils :

1. **iTerm2 et macOS** reviennent dans les conseils d'exécution en parallèle. Sous Windows,
   l'équivalent est plusieurs onglets de Windows Terminal, et les notifications système ne se
   comportent pas pareil.
2. **`uv`, `uvx` et `bun`** apparaissent dans quelques exemples d'outillage. Ils sont exclus ici :
   `npx` seulement, et Python en bibliothèque standard.
3. **Les conseils de coût** raisonnent souvent par jeton facturé. Tout BONDS tourne sur
   l'abonnement, donc ces conseils se lisent comme des conseils de contexte, pas de facture.

**Le conseil 07.01 est le seul à ne pas discuter** : pas de `--dangerously-skip-permissions` pour
du travail courant. Préautoriser ce dont on a besoin vaut mieux que tout désactiver. C'est aussi
la position de BONDS, et le garde-barrière relève ce drapeau comme un motif bloquant.

## Comment s'en servir sans le lire en entier

Le fichier fait 1 462 lignes : ne le charge pas en entier. Chercher par thème avec `grep` sur
`references/TIPS.md`, lire les trois ou quatre conseils du thème, et s'arrêter là.

```bash
grep -n "^## " core/skills/playbook-claude-code/references/TIPS.md     # les 17 thèmes
grep -n -A 12 "^## 05" core/skills/playbook-claude-code/references/TIPS.md   # un thème entier
```

## Ce que ce skill ne fait pas

Il ne parle ni de design, ni de référencement, ni du métier web. Pour la méthode de travail
propre à BONDS, voir `docs/RETOURS.md`, qui recense ce qui a réellement cassé sur cette machine,
avec la règle qui en découle. Les deux se lisent ensemble : le playbook dit ce que l'outil permet,
les retours disent ce qui a fait mal ici.
