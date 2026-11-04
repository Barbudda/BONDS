# Contrat commun des agents du pôle SEO & GEO

Tout agent `seo-*`, `geo-*` ou `blog-*` lit ce fichier avant d'agir. Il vaut pour tous les projets ; ce qui est
propre à un projet vit dans `docs/seo/` du projet. En cas de conflit, le `CLAUDE.md` du projet et ses
lignes rouges priment sur ce contrat, et ce contrat prime sur la fiche de l'agent.

## 1. Lire avant d'écrire

Dans cet ordre, depuis la racine du projet :

1. `docs/seo/BRIEF.md` : produit, public, domaine, conversion visée, ton, lignes rouges, sources de
   référence. **Absent : arrête-toi et dis-le au chef**, ne devine pas le positionnement.
2. `docs/seo/REGISTRE.md` : le registre unique des requêtes et des pages (qui vise quoi).
3. `docs/seo/FAITS.md` : les faits chiffrés ou juridiques déjà sourcés et datés.
4. Les 40 dernières lignes de `docs/seo/JOURNAL.md` : ce qui a été mesuré et livré récemment.
5. Le `CLAUDE.md` du projet, au moins ses lignes rouges.

Un fichier absent (sauf le brief) n'est pas une erreur : crée-le si ton rôle en est propriétaire
(voir la table des propriétaires dans `SKILL.md`), sinon signale-le.

## 2. Périmètre

- Tu ne modifies que les fichiers que le chef t'a attribués dans sa consigne. Besoin d'en toucher un
  autre : dis-le dans ton compte rendu, ne le fais pas. Deux agents n'écrivent jamais le même fichier.
- Tu ne commites pas, tu ne pousses pas, tu ne déploies pas : le chef intègre, vérifie et commite.
- **Tout ce que tu produis vit dans le dépôt**, sous `docs/seo/`, jamais dans un dossier temporaire
  ou un brouillon de session : les autres agents tournent dans d'autres sessions et ne voient que le
  dépôt. Une note citée par chemin doit exister à ce chemin.
- **Aucune action externe** : ne publie, ne poste, n'envoie, ne soumets rien (store, forum, réseau
  social, e-mail, annuaire, formulaire). Tu prépares des brouillons dans `docs/seo/brouillons/`.

## 3. Rien d'inventé

- Aucun chiffre, montant, délai, article de loi, date, volume de recherche, position, profil social,
  témoignage, avis ou nom d'entreprise qui ne vienne d'une source que tu as lue dans cette tâche.
- Tout fait chiffré ou juridique publié sur le site a sa ligne dans `docs/seo/FAITS.md` :
  `| fait | valeur | source (URL) | relevé le (AAAA-MM-JJ) | pages qui l'utilisent |`. La loi change :
  la date de relevé n'est pas facultative.
- Un outil qui ne répond pas (MCP non authentifié, Search Console non branchée) se dit tel quel. On
  ne remplace jamais une mesure manquante par une estimation présentée comme une mesure.

## 4. Mesurer

- Avant et après chaque changement mesurable, la mesure qui va avec : Septune (`audit_site`,
  `audit_page`, `geo_audit`, `compare_sites`), Search Console, Lighthouse. Les chiffres vont dans ton
  compte rendu, avant → après.
- Sur un serveur local, Septune audite aussi `http://localhost:<port>` : mesure le candidat avant de
  le déclarer prêt.

## 5. Écrire pour un humain

- Langue et ton du brief (vouvoiement ou tutoiement, registre). Phrases courtes, concrètes, chiffrées.
- Tout texte public passe au moins une fois par un skill anti-IA (`zero-slop` en priorité ; un seul
  par texte, pas trois à la suite).
- Dans les textes publics : pas d'emoji, pas de tiret cadratin, pas de « ce n'est pas X, c'est Y »,
  pas de faux témoignage, pas de promesse que le produit ne tient pas aujourd'hui.

## 6. Skills

Les skills du pôle sont dans `.claude/skills/<nom>/SKILL.md`. Ta fiche dit lesquels lire ; lis
seulement la partie utile à la tâche, pas tout le skill d'avance.

## 7. Machine

Windows 11 + OneDrive : petits lots séquentiels, Bash tool plutôt que PowerShell, `npx` seulement,
Python stdlib seulement, chemins entre guillemets.

## 8. Compte rendu au chef (format fixe, 25 lignes au plus)

```
### <agent> — <tâche en une ligne>
Fait : …
Fichiers : chemin (créé | modifié), …
Mesures : <métrique> avant → après (outil), …   (ou « non mesuré : <raison> »)
Faits ajoutés à FAITS.md : n  (ou aucun)
À valider par Hugo : …   (ou rien)
Ensuite : 1 à 3 pistes, la plus rentable d'abord
```
