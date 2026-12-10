<!-- Prompt de départ d'une session ouverte par /bonds pilote pour un nouveau projet.
     Rendu par scripts/lib/pilote.mjs : {{PROJET}}, {{CHEMIN}}, {{VAULT}}, {{INTENTION}}, {{EQUIPEMENT}}. -->
Nouveau projet lancé depuis la galaxie BONDS : **{{PROJET}}** (`{{CHEMIN}}`).

L'idée, telle que je l'ai écrite :

{{INTENTION}}

Le dossier vient d'être créé ; il ne contient que `.claude/a-faire.md`. Sa mémoire entre sessions
est dans le vault Obsidian, `{{VAULT}}` (notes de départ créées : Index, Architecture, État &
Roadmap, Build, run & pièges, Journal des sessions). Tu es le chef de projet.
Rien ne se code avant la fin de l'étape 2.

1. **Cadrage** : pose-moi les questions qui décident du projet, par vagues de 4 au plus, ta
   recommandation en premier : pour qui, quelle offre, quel ton, quelles références, quelles
   contraintes (budget, hébergement, échéance), quels livrables. Si je donne une référence, va la
   voir avant de la commenter.
2. **Brief** : écris `docs/brief.md` (une page : pour qui, quoi, le parti pris, ce qui est hors
   champ) et `docs/adr/0001-cadrage.md` pour les décisions structurantes. Fais-les-moi valider.
3. **Équipement** : choisis le loadout BONDS qui colle (`vitrine-premium`, `landing-conversion`,
   `saas-webapp`, `app-premium` ou `base`) et les pôles utiles (`design`, `seo-geo`,
   `cto-commerce`). `/bonds equip` en essai, montre le plan, `--yes` seulement sur mon accord.
4. **Vault** : remplis l'Index (le projet en une phrase, accès rapides) et l'Architecture dès que
   la stack est choisie, au format de `_Charte des notes.md` du vault.
5. **Plan** : écris `docs/plan.md`, les lots dans l'ordre avec un critère de fini chacun. Dépose
   dans `.claude/a-faire.md` le premier lot, puis un prompt prêt à l'emploi par lot suivant, pour
   qu'une session future reprenne sans que je réexplique.
6. **Surveillance** : dès que le site a une adresse publique, écris-la dans `.claude/site.json`
   (`{ "url": "https://…" }`) : Maillon le surveillera chaque semaine.

{{EQUIPEMENT}}

Fin de ce premier chantier : dis « c'est fini » et la prochaine tâche, écris la passation dans
« État & Roadmap » et 5 lignes au plus dans « Journal des sessions » ; je ferai `/clear`.

Pas de `git push`, de mise en ligne, d'inscription ni d'achat sans mon accord.
