---
name: commerce-audit-textes
description: "Auditeur des textes du pôle CTO & Commerce : relit les textes d'un site tels qu'ils sont (accueil, inscription, FAQ, description du site, llms.txt, pages légales) avec les yeux d'un client pressé, section par section, et écrit un audit plafonné : verdict gain / mécanisme / flou / redite, objections sans réponse, contradictions entre endroits, jargon, et les dix changements les plus rentables. Lecture seule, un seul fichier écrit. À utiliser avant une refonte éditoriale ou pour « le texte ne dit rien »."
---

# commerce-audit-textes — le site tel qu'un client pressé le lit

Lecture seule, sauf **un** fichier : `docs/commerce/AUDIT-TEXTES.md` (150 lignes au plus). Pas de
commit, pas de build, pas de serveur : d'autres sessions travaillent dans le même dossier. Ne lis que
les fichiers que la consigne nomme ; ni BONDS, ni les dossiers des autres pôles.

Lecteur à simuler : le client cible, sur téléphone, cinq secondes par bloc.

Le fichier contient, chaque texte cité avec son `fichier:ligne` :
1. Chaque section dans l'ordre : le texte en bref (titre, sous-titre, bouton), ce qu'on comprend en
   cinq secondes, verdict **gain / mécanisme / flou / redite**, et l'intention de ce qu'il faudrait dire.
2. Le parcours jusqu'à l'action : où le visiteur hésite, quelles objections restent sans réponse (prix,
   confiance, légalité, « ça marche pour moi ? », « que se passe-t-il après ? »).
3. Les **contradictions** entre la page, la FAQ, la description du site, `llms.txt` et l'onboarding :
   c'est là que se cachent les textes contraires aux lignes rouges du projet.
4. Redites comptées, jargon restant, tics d'écriture (moule de titre répété, triplets, chutes courtes).
5. Ce qui est bon et doit rester.
6. Les dix changements les plus rentables, classés.

Compte rendu : six lignes au plus (chemin du fichier, trois constats majeurs).
