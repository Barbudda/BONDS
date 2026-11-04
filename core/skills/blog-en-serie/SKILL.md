---
name: blog-en-serie
description: "Produire des articles de blog en masse au moindre coût en tokens : un fichier par article avec corps en Markdown et champs déduits, faits portés par l'article avec une citation mot pour mot, vérificateur automatique de tout ce qu'une machine peut juger, contrôle des citations dans leurs sources par script, relecture réduite aux faits non retrouvés, aux chapeaux et à un article sur trois. À utiliser pour « blog en volume », « beaucoup d'articles », « économiser des tokens », « standardiser les articles », ou avant toute vague de plus de cinq articles."
---

# Blog en série — de la masse sans gaspillage

Constat (Terouva, novembre 2026, R116) : dans une production d'articles par agents, les tokens
partent moins dans l'écriture que dans quatre gaspillages répétés à chaque article.

| Gaspillage | Remède |
|---|---|
| Chaque tâche relit tout le contexte (BONDS, contrat, brief, modèles) ; les sessions longues renvoient leur historique à chaque tour | une **méthode d'une page** qui remplace ces lectures ; une vague commence sur un contexte vidé ; consigne de trois lignes |
| Le format recopie (sources, sommaire, FAQ, temps de lecture, JSX bavard, faits recopiés trois fois) | **un fichier par article**, corps en Markdown restreint, tout ce qui se déduit est calculé ; les faits vivent dans l'article |
| La relecture fait le travail d'une machine (longueurs, liens, tirets, chiffres sans source) et provoque des allers-retours | un **vérificateur** automatique que l'auteur passe au vert avant de rendre |
| Le relecteur rouvre chaque source | chaque fait porte une **citation mot pour mot** ; un script la cherche dans la source ; seul l'introuvable est relu |

## Mettre en place (une fois par projet)

1. **Format** : `content/blog/<slug>.<ext>`, un seul fichier par article, copié d'un `_gabarit`. Champs
   saisis : slug, titre, titre SEO, description, chapeau-réponse, date, pilier, format, guide pilier,
   guides liés, statut, **requête-mère**, **faits** (`fait`, `valeur`, `source`, `titreSource`,
   `releveLe`, `citation`), corps. Déduits par une fonction : sources (une par URL des faits),
   sommaire (intertitres), temps de lecture, FAQ balisée (intertitres en « ? » et leur premier
   paragraphe, déjà visibles : R81).
2. **Index généré** depuis le dossier avant le build, et un test qui refuse un index en retard (R114).
3. **Rendu** séparé du format : la liste des articles se lit sans charger le framework, ce qui garde
   les tests rapides et indépendants de l'environnement.
4. **Vérificateur** (`blog:verifier`) : limites des champs, au moins 3 faits sourcés, datés et cités,
   au moins 3 intertitres, réponse de 35 à 70 mots sous chaque question, ancres uniques, tournures
   interdites (tiret cadratin, emoji, registre interdit par le brief, tics d'IA), liens internes
   existants et aucun brouillon lié depuis un article publié, lien vers le guide pilier, **aucun
   montant ni pourcentage absent des faits**, une requête-mère par article.
5. **Sources** (`blog:sources`, hors de `npm test`) : télécharge chaque source, normalise le texte,
   y cherche la citation.
6. **Méthode d'une page** dans le projet : qui lit quoi, le circuit, le format du compte rendu.

Implémentation de référence : Terouva, `apps/web/lib/blog-format.ts`,
`apps/web/components/blog/Markdown.tsx`, `apps/web/lib/blog-serie.test.ts`,
`apps/web/lib/blog-sources.test.ts`, `apps/web/content/blog/_gabarit.ts`,
`docs/seo/blog/METHODE-SERIE.md`.

## Le circuit

- **Chef** : une ligne de mission par article (`slug · requête · pilier · format · guide pilier ·
  angle`) dans le plan de vague ; consigne aux rédacteurs : « écris les lignes N à M selon la
  méthode » ; 5 à 6 articles par rédacteur et par tour.
- **Rédacteur** : lit la méthode, le gabarit, ses lignes, les intertitres du guide pilier, les trois
  premiers résultats de la requête ; écrit ; passe les deux scripts au vert ; rend une ligne par article.
- **Relecteur** (jamais l'auteur) : seulement des articles verts ; lit les faits non retrouvés, puis
  titre, chapeau et intertitres de chaque article, puis un article sur trois en entier (si l'un tombe,
  tout le lot est relu) ; une ligne de verdict par article, un fichier par vague ; une contre-relecture
  ne lit que le diff.
- **Publication** par lots ; une publication d'articles seuls n'appelle pas de porte anti-régression
  complète (build vert et trois adresses contrôlées), la porte reste due quand le code change.

## Boucle d'amélioration (à chaque vague)

Mesurer la consommation avant et après (fenêtres du forfait, contexte des sessions), puis :
- **chaque défaut qui revient en relecture devient une règle du vérificateur** et une ligne de
  « pièges connus » : un défaut récurrent qui fait tomber un article tiré au sort fait relire tout le
  lot, c'est le poste le plus cher (Terouva, vague 6 : âge Visale, mention manuscrite) ;
- le relecteur **applique lui-même** une correction exacte et repasse le vérificateur avant de rendre ;
- préférer les sources que le script lit (les sites qui renvoient 403 aux robots coûtent une lecture
  humaine à chaque vague) ; réutiliser un fait déjà validé avant d'en chercher un ;
- moins de tours par session (moins de rédacteurs, plus d'articles chacun) : l'historique d'une
  session conservée repart à chaque tour.

- **sessions neuves** pour écrire, relire et planifier, avec une consigne de trois lignes qui renvoie
  à la méthode ; vider le contexte d'une session avant de la réutiliser ; relayer le chef par une
  session neuve et un fichier de relais quand son propre contexte dépasse les trois quarts ;
- une règle proposée par la relecture ne s'adopte qu'après avoir tourné sur **tout le corpus**
  publié (faux positifs d'abord).

Repères mesurés sur Terouva (forfait Max, fenêtre de 5 h) : vague 6, sessions conservées, ≈ 1 point
par article de bout en bout ; vague 7, sessions neuves, ≈ 0,55. Une session neuve finit autour de
240 000 tokens de contexte, une session conservée au-delà de 530 000.

## Ce que la méthode ne remplace pas

L'apport (ce que les trois premiers résultats ne disent pas), l'angle juste pour la requête, la
nuance juridique : aucune règle mécanique ne les juge. C'est pour eux que la relecture garde du temps.
