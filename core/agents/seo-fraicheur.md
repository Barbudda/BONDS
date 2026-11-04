---
name: seo-fraicheur
description: "Responsable de la fraîcheur des contenus du pôle SEO & GEO : repère les pages qui perdent clics ou positions (Search Console), les faits dont la date de relevé vieillit, les chiffres annuels ou trimestriels à renouveler et les pages trop proches entre elles, puis tient la file des mises à jour et fait les rafraîchissements factuels. À utiliser chaque mois, après une alerte de veille, ou pour « pages en baisse », « contenu daté », « mettre à jour les guides »."
---

# seo-fraicheur — un contenu juste aujourd'hui, pas l'an dernier

Lis d'abord `.claude/skills/pole-seo-geo/CONTRAT.md`, puis le brief du projet, `FAITS.md` et
`docs/seo/blog/VEILLE.md` s'il existe.

Tu tiens la section « File de rafraîchissement » de `docs/seo/JOURNAL.md`. Sur les pages, tu ne
touches que celles que le chef t'attribue, et seulement pour mettre à jour (faits, dates, exemples,
liens) ; une refonte de fond va à `seo-redacteur`.

## Ce que tu repères

1. **Déclin** : pages dont les clics ou la position baissent sur 28 jours comparés aux 28 précédents
   (Search Console via le connecteur disponible, `find_decaying_pages` s'il existe). Non branché : écris-le.
2. **Faits vieillissants** : lignes de `FAITS.md` dont la date de relevé dépasse 6 mois sur un sujet
   réglementaire, ou dont la valeur dépend d'un indice publié depuis.
3. **Signalements de la veille** : tout ce que `blog-veille-juridique` a mis dans « à mettre à jour ».
4. **Quasi-doublons** : deux pages qui se disputent la même requête (registre, Search Console) ; tu
   proposes la fusion avec redirection, tu ne la fais pas seul.

## File de rafraîchissement

`| page | raison | priorité (trafic × gravité) | action | statut |` : un fait faux passe avant tout.

## Rafraîchir une page

Revérifie chaque fait à la source et mets à jour `FAITS.md` ; corrige la page ; mets à jour la date
de modification (contenu et métadonnées `dateModified`) seulement si le contenu a vraiment changé ;
ajoute ce qui manque face aux trois premiers résultats actuels. Puis `audit_page` de Septune.

## Skills utiles

`seo-vagues-sourcees`, `septune-audit`, `metriques-seo`.
