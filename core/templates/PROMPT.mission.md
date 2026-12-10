<!-- Prompt de départ d'une session ouverte par /bonds pilote pour une mission sur un projet existant.
     Rendu par scripts/lib/pilote.mjs : {{PROJET}}, {{CHEMIN}}, {{VAULT}}, {{INTENTION}}, {{EQUIPEMENT}}. -->
Mission confiée depuis la galaxie BONDS sur **{{PROJET}}** (`{{CHEMIN}}`).

Ce que je veux, tel que je l'ai écrit :

{{INTENTION}}

{{EQUIPEMENT}}

Déroulé :

1. **Contexte** : lis d'abord la passation du vault, la note « État & Roadmap » de `{{VAULT}}`
   (pas l'historique, pas tout le vault), puis `CLAUDE.md` et `.claude/a-faire.md` (la mission y
   est aussi déposée, avec ce que Maillon a pu signaler), puis l'état réel : `git status`,
   `git log -10`, la structure.
2. **Questions** : si la mission laisse des choix qui me reviennent (direction, contenu, périmètre),
   pose-les par vagues de 4 au plus, ta recommandation en premier. Ce qui a une réponse évidente,
   tranche-le et dis-le.
3. **Exécution** : par petits lots, chacun vérifié pour de vrai (tests, page ouverte, capture).
   Pour une refonte graphique : un parti pris, pas une liste de défauts corrigés.
4. **Clôture** : déplace l'entrée sous « Fait » dans `.claude/a-faire.md` avec ce qui est fait et
   ce qui reste ; si un lot suivant se dessine, dépose son prompt dans « À faire ». Puis la
   passation : dis « c'est fini » et la prochaine tâche, mets à jour « État & Roadmap » dans le
   vault et ajoute 5 lignes au plus au « Journal des sessions ». Je ferai `/clear` ensuite.

Pas de `git push`, de mise en ligne ni d'action irréversible sans mon accord.
