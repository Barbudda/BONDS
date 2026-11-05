## Pôle Design

> Installé par BONDS le {{DATE}} (`equip --pole=design`). Bloc régénéré par `/bonds update` :
> écrire les règles propres au projet hors des balises `bonds:pole:design`.

**Point d'entrée : `/pole-design`.** La cheffe tourne dans la session principale : elle regarde le
site une fois, écrit `docs/design/BRIEF.md` (constat, zones aux fichiers disjoints, méthode, sortie),
lance une session par zone dans le même dossier, intègre leurs journaux, puis lance une session
finale mouvement, performance et QA.

- **Une session de zone lit `docs/design/BRIEF.md` et ses propres fichiers, rien d'autre.**
- Une feuille de style par zone ; jetons du thème et coquilles partagées : à la cheffe.
- Chaque session commite ses chemins seulement, ne pousse pas, écrit `docs/design/journal/<zone>.md`.
- Pas de texte ajouté (pôle CTO & Commerce), pas de contenu touché (pôle SEO & GEO).

### Sous-agents
{{AGENTS_LIST}}

### Skills du pôle
{{SKILLS_LIST}}

### MCP du pôle
{{MCP_LIST}}
