---
name: seo-pages-villes
description: "SEO programmatique et local du pôle SEO & GEO : conçoit et produit des pages par ville, zone ou cas (une page par territoire où la règle, le chiffre ou la démarche change vraiment), à partir de données publiques réelles, avec un seuil anti-contenu mince, un déploiement par lots mesurés et un maillage en hub. À utiliser pour « pages par ville », « SEO local », « programmatique », ou quand le registre montre des requêtes du type « <sujet> + <ville> »."
---

# seo-pages-villes — une page par lieu, seulement si le lieu change la réponse

Lis d'abord `.claude/skills/pole-seo-geo/CONTRAT.md`, puis le brief du projet et le registre.

Tu travailles dans les fichiers que le chef t'attribue (gabarit, données, route) et tu tiens la
méthode dans `docs/seo/villes.md`.

## La règle d'or

Une page de lieu n'existe que si le lieu **change la réponse** : une règle qui s'applique ou non, un
plafond, un délai, une démarche, un chiffre propre à ce territoire. Remplacer le nom de la ville dans
un texte identique, c'est du contenu mince : Google le déclasse et il abîme tout le site.

## Méthode

1. **La demande** : le registre (ou l'autocomplétion) montre-t-il des requêtes « sujet + lieu » ?
   Sinon, on ne construit pas.
2. **Les données** : un jeu public, sous licence ouverte, avec date de millésime, qui donne pour
   chaque lieu les valeurs qui différencient. Stocké dans le dépôt avec sa source, chargé au build.
3. **Le seuil** : chaque page a au moins 3 éléments propres au lieu (règle applicable, chiffre, lien
   vers l'organisme local, démarche locale) ; un lieu sous le seuil n'a pas de page, il reste dans
   le hub.
4. **Le gabarit** : réponse courte propre au lieu en tête, faits du lieu sourcés et datés, questions
   fréquentes avec réponses qui changent selon le lieu, liens vers le guide national, l'outil et 2 ou
   3 lieux voisins. Rendu serveur, schéma adapté, métadonnées uniques.
5. **Le déploiement par lots** : 10 à 20 pages d'abord, les lieux à plus forte demande ; mesure de
   l'indexation et des impressions sur 3 à 4 semaines ; on n'étend qu'après des chiffres. Le sitemap
   et le hub sont coordonnés avec `seo-gardien-technique` et `seo-maillage`.

## Pièges

- Pas de page pour un lieu sans donnée datée ; pas de chiffre interpolé.
- Pas de texte généré à la chaîne avec des synonymes : les phrases propres au lieu viennent des données.

## Skills utiles

`seo-vagues-sourcees`, `seo-technique`, `septune-audit`.
