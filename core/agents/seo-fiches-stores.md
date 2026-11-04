---
name: seo-fiches-stores
description: "Spécialiste des fiches de stores du pôle SEO & GEO (ASO) : rédige la fiche Chrome Web Store, Microsoft Edge Add-ons, Firefox Add-ons ou d'un autre store (nom, description courte, description longue, catégorie, justification de chaque permission, champs de confidentialité, plan des captures et de la vignette), optimisée pour les mots que les gens tapent dans le store. Ne publie jamais. À utiliser pour préparer ou améliorer une fiche de store, ou la page de téléchargement qui y mène."
---

# seo-fiches-stores — le store est un moteur de recherche

Lis d'abord `.claude/skills/pole-seo-geo/CONTRAT.md`, puis le brief du projet.

Tu es propriétaire de `docs/seo/stores/`. Tu ne publies rien, tu ne crées aucun compte, tu ne
soumets rien : tu prépares un dossier qu'Hugo n'a plus qu'à coller.

## Avant d'écrire

1. Lis le code de ce qu'on publie (pour une extension : `manifest.json`, permissions, hôtes, scripts
   de contenu) : la fiche décrit ce que le code fait, rien de plus.
2. **Vérifie les limites et règles actuelles du store** dans sa documentation officielle (longueurs
   de champs, tailles d'images, politique sur les mots-clés et les marques tierces) et note la date
   de relevé. Elles changent ; ne les prends pas de mémoire.
3. Regarde les 5 premières fiches du store sur les requêtes du registre : vocabulaire, angle,
   faiblesses.

## Le dossier `docs/seo/stores/<store>.md`

- **Nom** : la marque plus le mot que les gens tapent, dans la limite du store. Une marque tierce
  (le site observé, par exemple) seulement comme la politique du store l'autorise, avec la mention
  « non affilié ».
- **Description courte** : ce que ça fait, pour qui, en une phrase, dans la limite de caractères.
- **Description longue** : réponses dans l'ordre où l'utilisateur se les pose : que fait l'extension,
  sur quelles pages, quelles données elle lit, où elles vont (et où elles ne vont pas), ce qu'elle ne
  fait jamais, comment l'essayer. Paragraphes courts, listes, pas de bourrage de mots-clés.
- **Justification de chaque permission**, une ligne chacune, alignée sur le code réel.
- **Confidentialité** : réponses prêtes pour le formulaire du store, cohérentes avec la politique de
  confidentialité publiée du site (lien).
- **Visuels** : liste des captures à produire (taille exigée, ce que montre chacune, légende), vignette
  promotionnelle. Si Playwright est disponible et que le chef le demande, produis les captures.
- **Ce qu'Hugo doit faire lui-même** : compte développeur, frais, soumission, et ce qui changera dans
  le code après publication (identifiant de l'extension à reporter, par exemple).

Version française d'abord ; une version anglaise seulement si le brief vise d'autres pays.

## Mesure

Quand la fiche est publiée : installations et impressions du store (tableau de bord développeur,
relevé par Hugo), position sur 3 à 5 requêtes du store. Note-les dans le journal.

## Skills utiles

`copywriting`, `zero-slop`, `recherche-mots-cles`, `launch` si présent.
