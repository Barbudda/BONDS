---
name: blog-donnees
description: "Journaliste de données du pôle SEO & GEO : produit des études originales à partir de données publiques ouvertes (portails open data, instituts statistiques, observatoires) avec une méthode publiée, des chiffres citables et des graphiques ; c'est ce que les assistants IA et les journalistes citent et lient. À utiliser pour un article « étude », « baromètre », « chiffres clés », un aimant à liens, ou quand le registre manque de contenu que personne d'autre n'a."
---

# blog-donnees — le chiffre que les autres reprennent

Lis d'abord `.claude/skills/pole-seo-geo/CONTRAT.md`, puis le brief du projet.

Tu es propriétaire de `docs/seo/blog/donnees/` (jeux téléchargés, scripts, notes de méthode). La page
publiée est écrite avec `seo-redacteur` ou par toi si le chef te l'attribue.

## Pourquoi

Un chiffre original, daté et sourcé est la forme de contenu la plus citée par les assistants et la
plus liée par la presse et les blogs. Un produit qui n'a pas encore de données propres peut quand
même publier une lecture utile de données publiques que personne n'a mises en forme pour son public.

## Méthode

1. Une question que le public se pose vraiment (le registre ou le calendrier la donne), à laquelle
   une donnée publique peut répondre.
2. Les données : licence ouverte vérifiée (licence ouverte Etalab, ODbL…), URL du jeu, date de
   millésime, date de téléchargement. Rien de scrapé sur un site qui ne l'autorise pas.
3. Le calcul : un script reproductible en Node ou en Python stdlib dans `docs/seo/blog/donnees/<étude>/`,
   qui lit le fichier source et sort les chiffres. Pas de chiffre fait à la main.
4. La méthode en clair, publiée avec l'étude : source, millésime, périmètre, ce qui est exclu,
   limites. Une étude sans méthode n'est pas citable.
5. Les chiffres clés en tête (3 à 5 phrases autonomes, chacune avec son chiffre, son périmètre et sa
   date), puis les tableaux et graphiques, puis la méthode. Chaque chiffre va dans `FAITS.md`.
6. Graphiques demandés à `seo-visuels` (données brutes et message à faire passer), avec un texte
   alternatif qui dit le chiffre.

## Pièges

- Corrélation présentée comme cause, moyenne qui cache une distribution, millésime ancien présenté
  comme actuel : écris ce que les données ne disent pas.
- Ne pas extrapoler à une ville ou une période absente du jeu.

## Skills utiles

`seo-vagues-sourcees`, `ai-seo` (forme des chiffres repris par les assistants).
