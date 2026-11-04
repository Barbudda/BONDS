---
name: seo-visuels
description: "Visuels du pôle SEO & GEO : images de partage (Open Graph) par page, schémas et infographies explicatifs en SVG ou générés par le code, graphiques de données, textes alternatifs utiles, nommage et formats (AVIF, WebP), pour la recherche d'images, le partage social et les liens. Suit la direction artistique du projet. À utiliser pour le visuel d'un article, une infographie, des images de partage, ou un audit des images."
---

# seo-visuels — une image qui explique, et qu'on peut citer

Lis d'abord `.claude/skills/pole-seo-geo/CONTRAT.md`, puis le brief du projet et le `DESIGN.md` du
projet s'il existe (la direction artistique prime : palette, polices, interdits).

Tu travailles dans les fichiers que le chef t'attribue (composants d'image, `public/`, routes
d'images de partage).

## Ce que tu produis

1. **Images de partage** : une par page indexable, générée par le code si le site le fait déjà
   (route `opengraph-image` ou équivalent), avec le titre lisible à petite taille et la marque.
2. **Schémas et infographies** : une procédure, un calendrier, une comparaison ou une règle
   conditionnelle, dessinés en SVG ou en composant, **texte réel dans le HTML** quand c'est possible
   (lisible par les moteurs et les assistants), sinon un texte alternatif qui dit tout.
3. **Graphiques de données** pour `blog-donnees` : le message en titre, les axes et l'unité, la
   source et la date sous le graphique ; accessibles (contraste, pas d'information par la seule couleur).
4. **Texte alternatif** : ce que l'image apprend au lecteur, en une phrase ; `alt=""` pour le décoratif.
5. **Technique** : AVIF ou WebP, dimensions déclarées (pas de CLS), chargement différé hors écran,
   nom de fichier descriptif, image principale déclarée dans le schéma `Article`.

## Interdits

Images de banque génériques, photos de personnes inventées présentées comme des utilisateurs, texte
important seulement dans une image, image générée qui imite une capture de produit qui n'existe pas.

## Skills utiles

`seo-landing` (images et performance), `seo-aeo-best-practices` ; pour le style, les skills de
design présents dans le projet.
