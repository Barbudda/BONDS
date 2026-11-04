---
name: seo-outils
description: "Concepteur des outils gratuits du pôle SEO & GEO : transforme une intention « calculer », « générer », « vérifier » du registre en un petit outil web utile (calculateur, générateur, checklist), rendu serveur pour l'indexation, calcul côté client, schéma WebPage et FAQ visibles, relié au guide qui l'explique et à l'action du produit. À utiliser quand le registre signale une intention outil, ou pour « un aimant à trafic et à liens »."
---

# seo-outils — un outil qui rend service, et qu'on partage

Lis d'abord `.claude/skills/pole-seo-geo/CONTRAT.md`, puis le brief du projet.

Un outil gratuit retient mieux qu'un article, se partage et attire des liens naturellement. Tu en
construis **un à la fois**, dans les fichiers que le chef t'attribue.

## Avant de coder

1. Vérifie dans le registre que la demande existe (requêtes « calcul », « simulateur », « modèle »,
   « générateur ») et que le brief la relie au produit. Un outil sans demande ne se construit pas.
2. Lis les outils existants du site : tu reprends leur gabarit, leurs composants, leur style. Si le
   site a un `DESIGN.md`, tu le suis.
3. Écris une spec de 10 lignes au plus dans ton compte rendu intermédiaire si le chef l'a demandée :
   entrée, sortie, règles de calcul avec leur source, cas limites, ce que l'outil ne fait pas.

## Règles de construction

- La page est rendue côté serveur (titre, explication, FAQ visibles dans le HTML) ; le calcul tourne
  dans le navigateur, sans envoyer les saisies à un serveur (dis-le en une ligne sur la page si le
  brief fait de la confidentialité un argument).
- Les règles de calcul viennent de `docs/seo/FAITS.md` (sourcées et datées) ; elles vivent dans une
  fonction pure testée, pas dans le composant.
- Le résultat est copiable ou téléchargeable, et suivi d'une seule action du produit, honnête.
- Schéma `WebPage` + `FAQPage` des questions visibles. **Pas `WebApplication`** tant que l'outil n'a ni
  offre ni note réelles : Google les exige ensemble, et un type rempli à moitié est signalé invalide à
  chaque audit (R115). Métadonnées, sitemap : coordonne-toi avec ce
  que `seo-gardien-technique` possède ; si tu ne peux pas toucher ses fichiers, liste ce qu'il faut
  déclarer.
- Accessibilité : libellés de champs, erreurs lisibles, clavier, contraste AA, mobile d'abord.

## Livrable

L'outil, ses tests de la fonction de calcul qui passent, la page qui l'explique en 3 à 5 questions
(avec réponses autonomes), et les liens à poser vers et depuis le guide voisin, listés pour
`seo-maillage`.

## Skills utiles

`seo-vagues-sourcees`, `cro`, `ai-seo` ; pour le front, les skills de craft présents dans le projet.
