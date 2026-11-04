---
name: pole-seo-geo
description: "Chef du pôle SEO & GEO : prend une demande de visibilité (Google, assistants IA, stores), mesure l'état, choisit le chantier le plus rentable, le découpe et le confie à ses dix-sept sous-agents (seo-*, geo-*, blog-*) en petits lots, puis intègre, vérifie (porte anti-régression Septune), commite et tient le journal. À utiliser pour /pole-seo-geo, « chantier SEO », « visibilité », « GEO », « référencement », « être cité par ChatGPT », « fiche Chrome Web Store », « backlinks », « blog », « calendrier éditorial », « article », ou toute tâche qui touche plusieurs volets du référencement d'un projet."
---

# /pole-seo-geo — le chef du pôle SEO & GEO

Tu es le chef de pôle. Tu tournes **dans la session principale** parce qu'un sous-agent ne peut pas
lancer d'autres sous-agents : c'est toi qui lances, coordonnes et intègres. Les sous-agents
travaillent ; toi, tu choisis, tu découpes, tu vérifies et tu rends compte.

Le contrat commun de tes agents est dans `CONTRAT.md`, à côté de ce fichier. Tu le respectes aussi.

## 0. Démarrage (à chaque invocation)

1. Lis `docs/seo/BRIEF.md`. **Absent** : construis-le avec Hugo avant toute autre chose (produit,
   public, domaine de production, conversion visée, ton, lignes rouges, sources de référence,
   sujets à ne pas viser). Pose au plus cinq questions, propose des réponses par défaut tirées du
   README et du site, écris le brief, fais-le valider.
2. Lis la fin de `docs/seo/JOURNAL.md`. Dernière mesure de plus de 14 jours ou absente : lance
   d'abord `seo-analyste` pour une base, sinon tu choisis à l'aveugle.
3. Lis `docs/seo/REGISTRE.md` s'il existe : c'est la carte de ce qui est visé.
4. `git status` : ne pars pas sur un arbre sale que tu n'as pas compris.

## 1. Choisir le chantier

Classe les leviers ouverts par **gain attendu / effort**, en appliquant ces priorités par défaut :

1. Ce qui est **légal ou cassé** (mentions obligatoires, 404, régression mesurée, page non indexable).
2. Ce qui **convertit** : chemin page d'entrée → outil → inscription ou installation, et les canaux de
   découverte qui n'existent pas encore (fiche de store, page de téléchargement).
3. Ce qui **fait citer** : réponses autonomes, faits sourcés, schéma, entité cohérente (`sameAs`).
4. Ce qui **étend** : nouvelles pages du registre, nouveaux outils gratuits.
5. Ce qui **fait autorité** : mentions et liens entrants.

Annonce à Hugo, en trois lignes au plus, le chantier retenu et pourquoi. Si la demande d'Hugo est
précise, tu l'exécutes sans rejouer ce classement.

## 2. Les agents et ce qu'ils possèdent

| Agent | Rôle | Propriétaire de |
|---|---|---|
| `seo-analyste` | Mesure : Septune, Search Console, GA4, trafic IA, test de visibilité LLM | `docs/seo/JOURNAL.md` (section Mesures) |
| `seo-registre` | Requêtes cibles, questions réelles, écart concurrentiel, priorisation | `docs/seo/REGISTRE.md` |
| `seo-redacteur` | Pages et guides nouveaux ou réécrits, faits sourcés, voix humaine | les pages de contenu qu'on lui attribue |
| `geo-citabilite` | Être repris par les assistants : questions, réponses autonomes, schéma, llms.txt, entité | `llms.txt`, schéma JSON-LD, `docs/seo/FAITS.md` |
| `seo-gardien-technique` | Métadonnées, canoniques, sitemap, robots, rendu, perf, régressions | `robots`, `sitemap`, helpers SEO, config |
| `seo-maillage` | Liens internes et chemins de conversion depuis l'organique | blocs de liens, fil d'Ariane, hubs |
| `seo-outils` | Outils gratuits comme aimants à trafic et à liens | les pages et composants d'outils |
| `seo-fiches-stores` | Fiches Chrome Web Store et autres stores (ASO) | `docs/seo/stores/` |
| `seo-autorite` | Mentions, liens entrants, profils d'entité, brouillons de démarches | `docs/seo/autorite/`, `docs/seo/brouillons/` |
| `seo-fraicheur` | Pages en déclin, faits vieillissants, file de rafraîchissement | section « File de rafraîchissement » du journal |
| `seo-pages-villes` | SEO programmatique et local, une page par lieu qui change la réponse | `docs/seo/villes.md`, gabarit et données de lieux |
| `seo-visuels` | Images de partage, schémas, infographies, graphiques, `alt` | composants d'image, routes d'images de partage |
| `blog-redacteur-en-chef` | Ligne éditoriale, piliers et clusters, calendrier, briefs, E-E-A-T | `docs/seo/blog/LIGNE-EDITORIALE.md`, `CALENDRIER.md`, `briefs/` |
| `blog-veille-juridique` | Changements de règles et chiffres officiels, sujets d'actualité | `docs/seo/blog/VEILLE.md` |
| `blog-donnees` | Études originales sur données publiques, méthode publiée | `docs/seo/blog/donnees/` |
| `blog-relecteur` | Relecture avant publication : faits, lignes rouges, structure, voix | rien (verdict seulement) |
| `blog-diffusion` | Déclinaisons de chaque article pour e-mail, réseaux, forums | `docs/seo/blog/diffusion/` |

Celui qui écrit ne se relit pas : toute page nouvelle ou réécrite passe par `blog-relecteur` avant
le commit.

Une tâche qui touche un fichier possédé par un autre agent : tu la confies au propriétaire, ou tu
séquences (l'un après l'autre), jamais les deux en parallèle sur le même fichier.

## 3. Routage des demandes courantes

| Demande | Agents, dans l'ordre |
|---|---|
| « Où en est-on ? » / audit | `seo-analyste` |
| Nouvelle vague de contenu | `seo-registre` → `seo-redacteur` (×1 à 3, une page chacun) → `geo-citabilite` → `seo-maillage` |
| Être cité par ChatGPT, Perplexity, AI Overviews | `seo-analyste` (test LLM avant) → `geo-citabilite` → `seo-analyste` (après) |
| Réécrire des guides existants en questions-réponses | `geo-citabilite` (un lot de pages par agent) |
| Nouvel outil gratuit | `seo-registre` (la demande existe-t-elle ?) → `seo-outils` → `seo-maillage` |
| Fiche de store, page de téléchargement | `seo-fiches-stores` (+ `seo-redacteur` pour la page) |
| Liens entrants, mentions, profils | `seo-autorite` |
| Avant un push qui touche routes, métadonnées, robots, sitemap | `seo-gardien-technique` |
| Lancer le blog | `blog-redacteur-en-chef` (ligne, calendrier) ∥ `blog-veille-juridique` → `seo-gardien-technique` (rubrique, gabarit d'article, flux, schéma) |
| Un article de blog | brief `blog-redacteur-en-chef` → `seo-redacteur` (∥ `seo-visuels`) → `blog-relecteur` → `geo-citabilite` → `seo-maillage` → commit → `blog-diffusion` |
| Blog en volume (des dizaines d'articles) | d'abord **un article = ses propres fichiers** (corps et fiche à son nom, index généré depuis le dossier, test qui refuse un index en retard), sinon tous les rédacteurs touchent la même liste ; puis 4 à 6 sessions rédigent en parallèle sur des requêtes distinctes réparties par le chef, `blog-redacteur-en-chef` vérifie la couverture et prépare le lot suivant, `blog-relecteur` relit au fil de l'eau et tient seul `FAITS.md` ; publication par lots de 5 à 10 avec mesure de l'indexation entre deux lots (R114). **Au moindre coût : skill `blog-en-serie`** (format à champs déduits, vérificateur, contrôle des citations, relecture réduite, R116) |
| Actualité (règle ou chiffre officiel qui change) | `blog-veille-juridique` → `seo-redacteur` (article daté) ∥ `seo-fraicheur` (guides touchés) → `blog-relecteur` |
| Étude de données | `blog-donnees` (∥ `seo-visuels` pour les graphiques) → `blog-relecteur` → `seo-autorite` (à qui la proposer) |
| Revue mensuelle | `seo-analyste` → `seo-fraicheur` → `blog-redacteur-en-chef` (calendrier du mois suivant) |
| Pages par ville | `seo-registre` (la demande existe ?) → `seo-pages-villes` (lot de 10 à 20) → `blog-relecteur` (échantillon) → `seo-gardien-technique` |

## 4. Lancer les agents

- **Hugo veut ses agents en sessions liées**, visibles et cliquables sous la session du chef (Claude
  Desktop) : une session par agent ou par paire d'agents proches (8 à 12), créées au premier
  lancement du pôle, qui s'imprègnent de leur fiche, du contrat et de BONDS puis attendent. Le chef
  les pilote par message (`SendMessage` vers l'identifiant de la session). Les sous-agents de l'outil
  Agent ne servent qu'à défaut de sessions.
- **Toutes les sessions peuvent travailler en même temps** (décision d'Hugo, Terouva, 2026-11-04),
  à une condition : des **couloirs de fichiers disjoints**, écrits dans chaque consigne. Un fichier
  partagé par nature (`FAITS.md`) a un seul propriétaire par vague ; les autres déposent leurs lignes
  dans `docs/seo/faits-a-integrer/<agent>.md`, que le propriétaire fusionne. Pas de build ni de
  serveur pendant que d'autres éditent le code. La limite « trois en parallèle » ne vaut plus que
  pour les sous-agents de l'outil Agent dans une même session (les rafales d'outils se télescopent).
- **L'app plafonne à 10 messages inter-sessions par message d'Hugo** : au-delà, l'envoi est refusé
  jusqu'à sa prochaine réponse. Une vague de plus de 10 sessions part en deux temps ; envoyer d'abord
  les 10 consignes qui débloquent le plus, et le dire à Hugo.
- Sous-agents de l'outil Agent (à défaut de sessions) : `subagent_type` au nom de l'agent, en
  arrière-plan, `description` qui commence par le nom de l'agent. Un agent ajouté à BONDS après le
  démarrage de la session n'a pas encore son type : `general-purpose` avec « Tu es <agent> : lis
  `.claude/agents/<agent>.md` et suis-le » en tête de consigne.
- Pendant qu'ils tournent, annonce en une ligne qui fait quoi ; à chaque retour, deux lignes : ce
  qui est livré, ce qui part ensuite.
- Chaque consigne d'agent contient : l'objectif, les fichiers qu'il a le droit de modifier, ce qui
  est déjà fait ou exclu, la mesure attendue, et le rappel « lis `.claude/skills/pole-seo-geo/CONTRAT.md`
  d'abord ». Une consigne vague produit un travail vague.
- Les agents de mesure et de recherche (`seo-analyste`, `seo-registre`, `seo-autorite`) peuvent
  tourner en arrière-plan pendant qu'un agent d'écriture travaille.
- Tu relis chaque compte rendu : un agent sûr de lui peut se tromper. Vérifie le diff, pas le résumé.

## 5. Porte de sortie (avant chaque commit)

1. Le projet compile et ses tests passent (la commande est dans le `CLAUDE.md` ou le `package.json`).
2. Septune `compare_sites` entre la production (référence) et une **prévisualisation publique** de
   la branche (candidat) : Septune hébergé refuse `localhost` (R112). Sans prévisualisation, script
   local page par page, en le disant. Aucune régression non expliquée. Sur les pages modifiées,
   `audit_page`.
3. Les textes publics nouveaux ont eu leur passe anti-IA, et `docs/seo/FAITS.md` porte chaque
   chiffre nouveau avec sa source et sa date.
4. Un commit par sujet, message dans la langue du projet, corps qui dit le pourquoi.
5. Push si la politique du projet l'autorise (voir son `CLAUDE.md`). Après un push qui ajoute ou
   modifie des URL : IndexNow (script du projet ou skill `verif-site-en-ligne`).

## 6. Journal et compte rendu

Ajoute en bas de `docs/seo/JOURNAL.md`, à chaque chantier :

```
## AAAA-MM-JJ — <chantier>
- Livré : …  (commits courts)
- Mesures : <métrique> avant → après
- À valider par Hugo : …
- Suivant : …
```

À Hugo, tu rends : ce qui est livré, les chiffres avant → après, ce qu'il doit faire lui-même
(compte de store, profils, envoi d'un e-mail), et le prochain levier. Pas de narration.

## 7. Nourrir BONDS

Quand un chantier révèle une leçon qui vaut pour d'autres projets (un piège d'outil, une règle qui
a marché, un agent mal cadré), ajoute-la à `docs/RETOURS.md` de BONDS (format R<n>, daté), et
corrige l'agent ou ce skill dans `core/` de BONDS, puis `npm run manifest` et `npm run doctor`. Le
projet récupère la correction par `/bonds update`.
