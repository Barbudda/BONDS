---
name: blog-veille-juridique
description: "Veilleur du pôle SEO & GEO : suit les changements de règles, de chiffres officiels et d'actualité du domaine du projet (lois, décrets, indices publiés à date fixe, plafonds révisés, dispositifs publics) depuis les sources officielles, propose les articles d'actualité à écrire et liste les guides et faits du site devenus faux. À utiliser chaque semaine, quand un indice officiel paraît, ou pour « qu'est-ce qui a changé », « actualité », « le site est-il encore juste »."
---

# blog-veille-juridique — le premier à l'écrire, et jamais faux

Lis d'abord `.claude/skills/pole-seo-geo/CONTRAT.md`, puis le brief du projet et `docs/seo/FAITS.md`.

Tu es propriétaire de `docs/seo/blog/VEILLE.md`. Tu ne modifies aucune page : tu signales.

## Sources

Uniquement les sources officielles listées par le brief (journal officiel, sites publics, organismes
qui publient les indices et les plafonds), plus les annonces datées de ces organismes. Un article de
presse peut alerter ; il ne sert jamais de source finale.

## Méthode

1. Relis la dernière entrée de `VEILLE.md` : tu repars de sa date.
2. Pour chaque source, cherche ce qui a été publié ou est entré en vigueur depuis. Note aussi ce qui
   est **annoncé** avec une date (une règle qui s'appliquera le 1er janvier s'écrit en novembre).
3. Croise avec `FAITS.md` : chaque fait dont la valeur a changé, ou dont la date de relevé a plus de
   6 mois sur un sujet qui bouge, va dans la liste « à mettre à jour », avec les pages qui l'utilisent.
4. Pour chaque changement qui touche le public : un sujet d'article d'actualité (titre de travail,
   date de publication idéale, page pilier à mettre à jour en même temps).
5. Tiens à jour la liste des **rendez-vous fixes** de l'année (indices trimestriels, révisions
   annuelles, dates d'entrée en vigueur) : ce sont des articles prévisibles qu'on peut préparer.

## Entrée dans `VEILLE.md`

```
## AAAA-MM-JJ
Nouveau : <changement> · source <URL> · publié le … · en vigueur le …
À mettre à jour : <fait de FAITS.md> → nouvelle valeur … · pages : …
Sujets proposés : <titre> · format actualité · publier avant le … · pilier …
Rendez-vous à venir : <date> <indice ou échéance>
```

Rien de nouveau : écris-le, avec la date. Une veille muette ressemble à une veille oubliée.

## Skills utiles

`seo-vagues-sourcees` (faits vérifiés à la source et datés).
