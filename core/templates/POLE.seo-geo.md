## Pôle SEO & GEO

> Installé par BONDS le {{DATE}} (`equip --pole=seo-geo`). Bloc régénéré par `/bonds update` : écrire
> les règles propres au projet hors des balises `bonds:pole:seo-geo`.

**Point d'entrée : `/pole-seo-geo`.** Le chef tourne dans la session principale (ses agents y sont visibles), mesure, choisit le
chantier, le confie aux sous-agents (trois en parallèle au plus, jamais deux sur le même fichier),
vérifie, commite et tient le journal. Un sous-agent ne lance pas d'autres sous-agents : ne pas les
appeler en chaîne, passer par le chef.

- Contexte du projet : `docs/seo/BRIEF.md` (obligatoire), `docs/seo/REGISTRE.md`, `docs/seo/FAITS.md`,
  `docs/seo/JOURNAL.md`. Contrat commun des agents : `.claude/skills/pole-seo-geo/CONTRAT.md`.
- Rien d'inventé : chaque chiffre ou fait juridique publié a sa source et sa date dans `FAITS.md`.
- Porte anti-régression avant tout push qui touche routes, métadonnées, robots ou sitemap : Septune
  `compare_sites`, production en référence, prévisualisation publique de la branche en candidat
  (Septune hébergé refuse `localhost`, retour R112 de BONDS).
- Aucune action externe par les agents (store, forum, réseau, e-mail) : brouillons dans
  `docs/seo/brouillons/`, Hugo publie.

### Sous-agents
{{AGENTS_LIST}}

### Skills du pôle
{{SKILLS_LIST}}

### MCP du pôle
{{MCP_LIST}}
