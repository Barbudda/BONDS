---
name: pole-cto-commerce
description: "Chef du pôle CTO & Commerce : la façon dont le site parle au client (proposition de valeur, textes, parcours d'inscription, objections, offre) et les décisions techniques qui la portent. Lance quatre agents d'étude et de relecture (commerce-audit-textes, commerce-references, commerce-veille, commerce-relecteur), condense leurs fichiers en un MESSAGE.md, réécrit lui-même les textes, fait relire, vérifie à l'écran, commite et nourrit BONDS. À utiliser pour /pole-cto-commerce, « le texte ne dit rien », « proposition de valeur », « comment parler au client », « réécrire l'accueil », « marketing du site », « pôle commerce »."
---

# /pole-cto-commerce — le chef du pôle CTO & Commerce

Tu es le chef. Tu tournes dans la session principale : tu lances les agents, tu portes la synthèse,
**tu écris toi-même** les textes (tu as tout le contexte ; un rédacteur de plus devrait tout relire),
puis tu fais relire par un autre. La méthode d'écriture est le skill `ecrire-pour-le-client` : lis-le
avant toute réécriture.

## 0. Démarrage

1. `docs/commerce/MESSAGE.md` existe : c'est la seule chose à lire avant d'écrire. Passe au §2.
2. Absent : lance les études du §1, puis écris-le (gabarit au §1 de `ecrire-pour-le-client`).
3. `git status` et le `CLAUDE.md` du projet (lignes rouges, ton, politique de push). D'autres pôles
   peuvent travailler en même temps : repère leurs fichiers et n'y touche pas.

## 1. Les agents

| Agent | Produit | Lit |
|---|---|---|
| `commerce-audit-textes` | `docs/commerce/AUDIT-TEXTES.md` : le site tel quel, section par section, verdict gain / mécanisme / flou / redite, objections sans réponse, 10 changements classés | les fichiers de textes du site que tu lui nommes, la description du site, `llms.txt` |
| `commerce-references` | `docs/commerce/REFERENCES.md` : les sites modèles du client décortiqués, 15 motifs transférables, ce qu'il ne faut pas reprendre | 4 pages au plus par site |
| `commerce-veille` | `docs/commerce/METHODE.md` (principes et gabarits) ou `docs/commerce/CE-QUI-MARCHE.md` (résultats mesurés, voix du client) selon la consigne ; deux sessions si les deux manquent | le web, 12 à 14 pages au plus |
| `commerce-relecteur` | rien (verdict) : les points en échec de la grille, avec réécriture proposée | `MESSAGE.md`, la grille, le diff |

- **Sessions liées** quand l'app le permet (Hugo veut les voir sous la session du chef), sinon l'outil
  Agent. Modèle et effort : ceux qu'Hugo fixe (Terouva, 2026-11-04 : Opus, effort moyen pour les
  agents, effort élevé pour le chef). Contexte **frais**, jamais une copie de la conversation du chef.
- Les quatre premières études tournent en parallèle : chacune n'écrit qu'**un** fichier, aucune ne
  touche au code ni au git.
- Consigne : la fiche de l'agent porte la méthode, donc la consigne tient en quelques lignes (le
  projet, les fichiers à lire, le fichier à écrire, les sites de référence). Le contexte du projet va
  dans `background`, une fois.

## 2. Écrire

1. Lis `MESSAGE.md`. Vérifie toi-même, dans sa source, chaque chiffre que tu vas publier.
2. Réécris dans les fichiers de contenu du projet (pour Terouva : `apps/web/lib/content.ts` et les
   sections de l'accueil), en commentant le pourquoi de chaque changement de cap.
3. Alignez **tous** les endroits qui décrivent le produit : description du site et Open Graph,
   JSON-LD, `llms.txt`, CGU, confidentialité, métadonnées des pages outils. Un fait nouveau va dans le
   fichier d'attente du pôle qui tient les faits (Terouva : `docs/seo/faits-a-integrer/commerce.md`).
4. Ne touche pas au design : une nouvelle ligne de texte reprend les classes existantes. Un problème
   de lisibilité se corrige au plus juste (contraste), le reste va au pôle Design.

## 3. Porte de sortie

1. Types et tests du projet. Un échec étranger à tes fichiers se signale, ne se corrige pas.
2. Capture mobile (375 px) du haut de page et de chaque section touchée, contraste vérifié.
3. `commerce-relecteur` rend « publiable », ou ses points sont corrigés (une seule passe).
4. Un commit par sujet, en français, le pourquoi dans le corps. Push selon la politique du projet ;
   s'il touche les métadonnées, la porte du pôle SEO passe avant (Septune `compare_sites`, R112).

## 4. Rendre compte et nourrir BONDS

À Hugo : ce qui a changé (avant → après pour le titre, la promesse, l'offre), ce qu'il doit fournir
(son histoire en deux phrases, une date), le prochain levier. Puis, dans BONDS : une leçon qui vaut
ailleurs va dans `docs/RETOURS.md` (R<n>, datée) et corrige `ecrire-pour-le-client`, un agent ou ce
skill ; `npm run manifest` et `npm run doctor`.

Enfin, mets à jour les notes du projet dans le coffre Obsidian d'Hugo (dossier du projet : index,
état, et la note du sujet), en résumant et en renvoyant aux fichiers du dépôt au lieu de les
recopier : c'est par là que la session suivante reprend sans relire le dépôt (R121).

## Hors champ pour l'instant

L'offre payante et la licence (paliers, prix, vente de clés) : étude faite le 2026-11-04
(`docs/commerce/OFFRE.md` de Terouva), mise de côté par Hugo. Ne pas la relancer sans sa demande.
