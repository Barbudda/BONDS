# PAS-IA — la checklist bloquante

> « Pas l'air fait par une IA » se juge sur trois plans : le **visuel**, le **texte**, le **code et
> son historique git**, plus la barre **perf / accessibilité** et quelques points de **structure**.
> `/bonds audit` déroule cette liste ; ce document en est la référence.

## Niveaux et outils

- **[BLOQUANT]** : le projet ne peut pas être déclaré fini tant que le point échoue.
- **[AVERTISSEMENT]** : signalé dans le rapport, n'empêche pas la livraison.
- Outils cités : `scripts/audit.mjs` (partie déterministe : grep, README, commits, secrets et les
  détecteurs numérotés des 48 signaux « vibecodé »), Impeccable `/audit` et `/critique` (skill
  `impeccable`), `playwright-cli` (captures et parcours), `chrome-devtools` (`lighthouse_audit`,
  trace perf, émulation), `hermes-humanizer` (réécriture du texte), `git log`.
- « Signal n » renvoie à la table « Les 48 signaux « vibecodé » » plus bas. Le skill core
  `signaux-vibecodes` la porte dans les projets, avec le pourquoi et les alternatives.
- « Retour Rn » renvoie à `docs/RETOURS.md`, la mémoire de terrain : l'incident qui a fait
  naître le critère y est raconté, avec le projet et la date.

## Visuel

| Niveau | Critère | Vérification |
|---|---|---|
| BLOQUANT | Impeccable `/audit` sans détecteur rouge sur chaque page ou écran | skill `impeccable` (argument `audit`) |
| BLOQUANT | Zéro Lorem Ipsum, zéro « Titre ici », zéro image de remplissage, zéro témoignage inventé (signal 12) | `scripts/audit.mjs` (grep, n° 12) |
| BLOQUANT | Pas de hero à dégradé violent ni de texte arc-en-ciel (signaux 1, 4), pas de look shadcn par défaut (card blanche, bouton bleu, emojis en guise d'icônes : signal 7) | skill `impeccable` (argument `critique`) + captures `playwright-cli` + `audit.mjs` n° 1, 4, 7 |
| BLOQUANT | Un seul point focal par écran ; on sait où regarder en une seconde | captures desktop / tablette / mobile, revue humaine |
| BLOQUANT | Toute image qui n'est pas de l'auteur porte son crédit visible (auteur, licence, lien) sous elle, et une légende dès que c'est une archive ou une vue d'un autre lieu (retour R28) | relecture des pages + licence relevée à la source |
| BLOQUANT | États vide, chargement, erreur, succès designés (pas « Loading… ») ; squelettes de chargement dans une app à données (signal 21) | parcours `playwright-cli` + `audit.mjs` n° 21 |
| AVERTISSEMENT | Stance tenue partout : 2 polices, 1 accent, un mot de ton, une densité ; aucun défaut de starter gardé sans décision écrite dans `DESIGN.md` (lucide brut, blanc pur, Inter / Geist / Space Grotesk, violet-noir, néon, pastels Tailwind : signaux 2, 3, 10, 20, 29, 30) | skill `impeccable` (argument `audit`), `DESIGN.md`, `audit.mjs` |
| AVERTISSEMENT | Mise en page et décor choisis, pas hérités du template : trois cartes, bande gauche, bento, trois tarifs, arrondis mous, ombres lourdes, verre dépoli, orbes, trame de points, fausse fenêtre terminal (signaux 5, 6, 8, 11, 13, 14, 17, 19, 22, 23) ; démo réelle du produit dans un hero SaaS (signal 18) | `audit.mjs` détecteurs + revue visuelle des captures |
| AVERTISSEMENT | Aucun chiffre mis en avant sans la phrase qui l'explique, aucun bloc de données posé pour remplir : un repère suivi d'une phrase vaut mieux que quatre nombres nus (retour R23) | revue visuelle des captures |
| AVERTISSEMENT | Responsive élégant, pas seulement « ça ne casse pas » | captures aux trois formats |
| AVERTISSEMENT | Hover, curseur, transitions entre sections soignés et utiles : pas de `hover:scale` ni de flèche animée sur tout (signaux 25, 28) | revue des captures et du parcours + `audit.mjs` n° 25, 28 |

## Texte

| Niveau | Critère | Vérification |
|---|---|---|
| BLOQUANT | Tout texte visible (UI, pages, README, e-mails) est passé par `hermes-humanizer` | skill `hermes-humanizer` |
| BLOQUANT | Aucun tic d'IA de la liste FR/EN d'`audit.mjs` (« plongeons », « dans un monde où », « il est important de noter », « en somme », « delve », « seamless », « leverage », « robust », « tapestry », « elevate », « unlock », « game-changer »…), ni le motif « ce n'est pas X, c'est Y » / « it's not X, it's Y » (signal 15) | `scripts/audit.mjs` (grep, n° 15) |
| BLOQUANT | Zéro emoji et zéro tiret cadratin dans le texte visible : interface, titres, boutons, README (signaux 7, 9) | `scripts/audit.mjs` n° 7, 9 |
| BLOQUANT | Contenu réel et spécifique au projet, pas de phrase valable pour n'importe quel site | relecture |
| BLOQUANT | Aucune date, aucun chiffre et aucun nom propre inventé pour combler un trou. Le trou reste visible, et il est écrit en commentaire d'en-tête du fichier de contenu (retour R29) | relecture + commentaires des fichiers de contenu |
| BLOQUANT | Aucune donnée d'un tiers publiée sans accord : comptes d'une entreprise d'accueil, nom d'une personne privée, document source non destiné au web. Vérifier par une requête réelle que le document n'est pas servi (retour R27) | relecture + `curl` sur les chemins sensibles en production |
| AVERTISSEMENT | Pas de listes de trois systématiques ni de listes en coches par réflexe (signal 16) ; le ton correspond au mot de direction choisi dans `DESIGN.md` | relecture + `audit.mjs` n° 16 |

## Code et historique git

| Niveau | Critère | Vérification |
|---|---|---|
| BLOQUANT | Aucun commentaire signature IA (« Generated by », « As an AI », paraphrase de la ligne suivante, bandeaux décoratifs) | `scripts/audit.mjs` (grep) |
| BLOQUANT | README sans emojis (signal 7), sans section vide, sans « Features » génériques ; il décrit ce projet-là | `scripts/audit.mjs` |
| BLOQUANT | Commits granulaires et crédibles : un sujet par commit, message en français, corps qui explique le pourquoi ; pas de commit fleuve « initial commit » à 200 fichiers après le premier | `git log --oneline`, `git log --stat` |
| BLOQUANT | Aucun secret dans l'historique ni dans le code ; `.env` git-ignoré, `.env.example` sans valeur | `scripts/audit.mjs` (grep `sk-ant`, `ghp_`, `token`…) |
| AVERTISSEMENT | Pas de sur-abstraction : helper à un seul usage, interface pour rien, config inutile, couche « au cas où » | relecture, agent `code-reviewer` si installé |
| AVERTISSEMENT | Pas de résidu : `.bak`, `TODO.md` vide, tests `skip`, fichiers générés commités | `git status`, `scripts/audit.mjs` |
| AVERTISSEMENT | Pas de `Co-Authored-By: Claude` dans les commits | `git log --format=%B` |

> **Note sur `Co-Authored-By`** : décision d'Hugo du 2026-09-09 — le trailer `Co-Authored-By: Claude`
> reste un **AVERTISSEMENT** signalé par `scripts/audit.mjs`, jamais un bloquant, et aucune règle n'est
> écrite dans les templates `CLAUDE.md` : il tranche au cas par cas, projet par projet.

## Performance et accessibilité

| Niveau | Critère | Vérification |
|---|---|---|
| BLOQUANT | LCP < 2,5 s | `chrome-devtools` `lighthouse_audit` |
| BLOQUANT | CLS < 0,1 (dimensions réservées, pas de saut de layout) | idem |
| BLOQUANT | INP < 200 ms (pas de JS lourd sur le thread principal) | idem |
| BLOQUANT | Contraste AA (≥ 4,5:1) sur tout texte | Lighthouse a11y + skill `impeccable` (argument `audit`) |
| BLOQUANT | `prefers-reduced-motion` respecté avec repli statique | émulation `chrome-devtools` ou `playwright-cli` |
| BLOQUANT | Focus visible au clavier, ordre de tab logique, navigation possible sans souris | Lighthouse a11y + parcours clavier |
| BLOQUANT (si 3D / WebGL) | Repli mobile (scène allégée ou image) ; FPS stable sur GPU intégré | captures mobile + trace perf CPU 4× |
| AVERTISSEMENT | Animations à 60 fps, easing sur mesure, durées cohérentes (150-400 ms en UI) | trace perf `chrome-devtools` |
| AVERTISSEMENT | Assets optimisés : AVIF/WebP, GLB Draco ou meshopt, KTX2, lazy hors viewport, libs 3D en import dynamique | Lighthouse (opportunités) |

## Structure

| Niveau | Critère | Vérification |
|---|---|---|
| BLOQUANT | Typecheck et tests passent ; les parcours critiques ont un test | `npm run typecheck`, `npm test` |
| BLOQUANT | `.env` git-ignoré, `.env.example` présent et documenté | `scripts/audit.mjs` |
| BLOQUANT si formulaire, newsletter, analytics ou paiement ; sinon AVERTISSEMENT | CGU et politique de confidentialité présentes, réelles, rédigées pour ce site et liées depuis le pied de page (signaux 26, 27) | `scripts/audit.mjs` n° 26, 27 + relecture |
| AVERTISSEMENT | Bloc BONDS de `CLAUDE.md` à jour ; `bonds-lock.json` cohérent avec le manifeste | `/bonds status`, `/bonds update` |
| AVERTISSEMENT | Les pièges rencontrés pendant le projet sont remontés dans `docs/RETOURS.md` de BONDS, et les assets qui ont vraiment tourné sont passés `vérifié` | relecture de `RETOURS.md`, `npm run manifest` |
| AVERTISSEMENT | README et doc reflètent l'état réel (commandes qui marchent, captures récentes) | relecture, exécution des commandes citées |
| AVERTISSEMENT | Pas de dépendance native, `npx` seulement, rien qui casse sous Windows + OneDrive | `package.json`, `npm run doctor` côté BONDS |

## Mise en ligne et référencement

Ces critères ne s'appliquent qu'à un site réellement publié. Ils viennent de Terouva (2026-10),
où chacun a correspondu à un défaut trouvé sur un site qu'on croyait propre : retours R35 à R40.

| Niveau | Critère | Vérification |
|---|---|---|
| BLOQUANT | Le site ne répond que sur **une** adresse : les autres hôtes (sous-domaine de la plateforme, `www`) redirigent en 301 vers le domaine canonique | `curl -I` sur chaque hôte |
| BLOQUANT | La canonique **réellement servie** sur le domaine pointe vers ce domaine, pas vers l'adresse de la plateforme (retour R35) | `node parcourir.mjs https://domaine` |
| BLOQUANT | Aucun lien mort, aucune page sans `<title>`, sans description, sans canonique, ni avec zéro ou plusieurs `h1` | `node parcourir.mjs` (skill `verif-site-en-ligne`) |
| BLOQUANT | Les données structurées décrivent ce qui existe : pas de prix annoncé si le prix n'est pas arrêté, pas de note ni d'avis inventés (retour R39) | relecture du JSON-LD |
| AVERTISSEMENT | Titres ≤ 60 signes suffixe compris, descriptions entre 70 et 160, tenus par un test (retour R38) | test du catalogue de pages |
| AVERTISSEMENT | Plan du site, `robots.txt` et flux construits depuis **une seule** source, pour qu'une page publiée ne puisse pas en être absente | relecture du catalogue |
| AVERTISSEMENT | Cibles tactiles ≥ 24 px, mesurées par script : aucun outil automatique ne le contrôle (retour R49) | script de mesure sur `button, a, input, select` |
| AVERTISSEMENT | Une alerte de performance est reproduite sous bridage avant d'être corrigée ; une première mesure sur cache froid n'en est pas une (retour R40) | trace avec 4G lente et processeur bridé |

## Honnêteté d'un produit pas encore sorti

| Niveau | Critère | Vérification |
|---|---|---|
| BLOQUANT | Aucun témoignage, avis ou logo client inventé, en particulier sur une page qui récolte des adresses (signal 12, retour R50) | relecture |
| BLOQUANT | Les chiffres affichés sont des faits vérifiables du produit, pas des statistiques d'usage inventées (retour R51) | relecture, source de chaque chiffre |
| BLOQUANT | Ce que la page promet existe : une capture, une démonstration ou une animation montre le produit réel, jamais une maquette présentée comme tel | relecture croisée page / produit |
| AVERTISSEMENT | Un texte généré par le produit a été relu avec **plusieurs profils**, pas seulement celui de la démonstration (retour R53) | essai manuel du générateur |

## Les 48 signaux « vibecodé »

Source d'origine : reel « 30 reasons your site looks vibecoded » (aj.on.ai, 2026), adopté par Hugo
comme référence.

> **Révision du 2026-11-11.** Le reel a été relu image par image, et la table ne le recopiait pas :
> une douzaine de nos signaux n'y figurent pas (fond blanc pur, ombres portées, liseré coloré,
> puces à coche, coins arrondis, grille de points, néon, pastels…), et une douzaine des siens
> manquaient ici. Six d'entre eux sont entrés sous les numéros 40 à 45 ; les autres étaient déjà
> couverts autrement (« vague button labels » par le n°35, « generic buzzword copy » par
> `avoid-ai-writing`, « broken third-party embeds » n'étant pas détectable statiquement). La table
> n'est donc pas « les 30 du reel plus des ajouts » : c'est **une liste maison, née de ce reel,
> complétée par ce qui a réellement cassé sur cette machine**.

Un signal **BLOQUANT** n'a pas sa place dans un projet fini. Un signal **AVERTISSEMENT**
est un défaut de starter : acceptable seulement s'il est délibéré, consigné dans `DESIGN.md` et tenu
partout. Détection : « audit.mjs n° X » désigne le détecteur du même numéro dans `scripts/audit.mjs`
(grep déterministe) ; « revue visuelle » = captures `playwright-cli` relues en session ; Impeccable
`/audit` recoupe les signaux de décor et de palette (1, 3, 5, 8, 19, 22, 23).

| N° | Signal | Sévérité | Détection | Alternative recommandée |
|---|---|---|---|---|
| 1 | Dégradé violent dans le hero (`bg-gradient-to-*` entre teintes saturées éloignées, `linear-gradient` à 2 arrêts saturés ou plus dans un hero ou un en-tête de section) | BLOQUANT | audit.mjs n° 1 + Impeccable | fond teinté ou texturé ; au plus un dégradé ton sur ton, presque invisible |
| 2 | Icônes lucide (`import … from "lucide-react"`) | AVERTISSEMENT | audit.mjs n° 2 | Phosphor, Tabler ou SVG maison ; lucide seulement si trait et taille sont personnalisés et cohérents |
| 3 | Fond blanc pur (`#fff`, `bg-white` sur `body`, `html` ou `main`) | AVERTISSEMENT | audit.mjs n° 3 | blanc cassé, crème, gris chaud ou froid, ou fond texturé |
| 4 | Texte arc-en-ciel (`bg-clip-text` + dégradé à 3 teintes ou plus) | BLOQUANT | audit.mjs n° 4 | titre en couleur pleine ; un seul accent fort |
| 5 | Ombres portées lourdes (`shadow-lg/xl/2xl`, `box-shadow` à grand flou) | AVERTISSEMENT | audit.mjs n° 5 | ombre douce à une seule direction, ou bordure fine |
| 6 | Trois cartes « Fonctionnalités » alignées (`grid-cols-3` sous un titre Features / Fonctionnalités) | AVERTISSEMENT | audit.mjs n° 6 + revue visuelle | sections asymétriques, une fonctionnalité par section |
| 7 | Emojis dans l'interface ou le README | BLOQUANT | audit.mjs n° 7 | aucun ; icône SVG cohérente ou rien |
| 8 | Verre dépoli (`backdrop-blur` + `bg-white/10` ou `bg-black/10`, « glass ») | AVERTISSEMENT | audit.mjs n° 8 | surfaces opaques, hiérarchie par le contraste |
| 9 | Tirets cadratins (—) dans le texte d'interface, FR ou EN | BLOQUANT | audit.mjs n° 9 | point, deux-points, virgule ; phrases plus courtes |
| 10 | Polices Inter, Geist ou Space Grotesk (`next/font/google`, `@import` Google Fonts, `font-family`) | AVERTISSEMENT | audit.mjs n° 10 | serif éditoriale + grotesque de caractère, nommées dans `DESIGN.md` |
| 11 | Bande colorée à gauche (`border-l-4 border-<couleur>`) | AVERTISSEMENT | audit.mjs n° 11 | hiérarchie par l'espacement, la graisse et la taille |
| 12 | Faux témoignages (« John Doe », « Sarah K. », « CEO at Acme », blocs 5 étoiles répétés) | BLOQUANT | audit.mjs n° 12 + relecture | témoignages réels (nom, entreprise, accord écrit) ou aucun |
| 13 | Grille bento (« bento » dans les classes ou composants, `col-span-2` / `row-span-2` mélangés) | AVERTISSEMENT | audit.mjs n° 13 | grille éditoriale dont les colonnes suivent le contenu |
| 14 | Fausse fenêtre de terminal (composant Terminal, `$ npm install` dans l'UI, trois points macOS) | AVERTISSEMENT | audit.mjs n° 14 + revue visuelle | vrai bloc de code coloré, ou capture du vrai terminal |
| 15 | Motif « ce n'est pas X, c'est Y » / « it's not X, it's Y » | BLOQUANT | audit.mjs n° 15 | dire ce que c'est, directement, avec un fait |
| 16 | Puces à coches (✓ ✔ ✅, `<Check />` en liste) | AVERTISSEMENT | audit.mjs n° 16 | liste typographique simple (tiret, numéro) ou prose |
| 17 | Trois tarifs (section Pricing à 3 cartes, Starter / Pro / Enterprise) | AVERTISSEMENT | audit.mjs n° 17 + revue visuelle | une ou deux offres réelles, ou devis expliqué |
| 18 | Pas de démonstration réelle du produit (hero SaaS sans capture ni vidéo) | AVERTISSEMENT | revue visuelle | capture ou vidéo du vrai produit, à jour |
| 19 | Arrondis mous partout (`rounded-2xl` / `rounded-3xl`, 10 occurrences ou plus) | AVERTISSEMENT | audit.mjs n° 19 | un rayon unique et petit tenu partout, ou angles vifs |
| 20 | Palette violet et noir (`bg-black` / `zinc-950` + accents purple / violet) | AVERTISSEMENT | audit.mjs n° 20 + revue visuelle | 1 accent fort, neutres riches |
| 21 | Pas de squelettes de chargement (aucun composant Skeleton ni `animate-pulse` dans une app à données) | AVERTISSEMENT | audit.mjs n° 21 + parcours `playwright-cli` | squelettes à la forme du contenu, dimensions réservées |
| 22 | Orbes radiales (divs décoratives `absolute rounded-full blur-3xl`) | AVERTISSEMENT | audit.mjs n° 22 | rien, ou une texture / photo intentionnelle |
| 23 | Trame de points (`radial-gradient` en motif, « dot-grid », `bg-dot`) | AVERTISSEMENT | audit.mjs n° 23 | rien, ou une trame liée à l'identité (papier, grain) |
| 24 | Icône étincelles (`Sparkles` de lucide, ✨) | AVERTISSEMENT | audit.mjs n° 24 | nommer la fonction ; pas d'icône « magie » |
| 25 | Flèches animées (`ArrowRight` + `group-hover:translate-x`) | AVERTISSEMENT | audit.mjs n° 25 | flèche statique ; interaction qui montre un état |
| 26 | Pas de CGU | BLOQUANT si formulaire, newsletter, analytics ou paiement ; sinon AVERTISSEMENT | audit.mjs n° 26 + relecture | CGU réelles, rédigées pour ce site |
| 27 | Pas de politique de confidentialité | idem 26 | audit.mjs n° 27 + relecture | politique réelle, adaptée aux traitements du site |
| 28 | Animations au survol partout (`hover:scale-105`, `hover:-translate-y`, 8 occurrences ou plus) | AVERTISSEMENT | audit.mjs n° 28 | interactions utiles ; hover seulement là où il informe |
| 29 | Couleurs néon (`#00ff…`, `fuchsia-400` / `cyan-400` sur fond sombre, « neon ») | AVERTISSEMENT | audit.mjs n° 29 + revue visuelle | un accent saturé sur neutres riches, contraste AA |
| 30 | Pastels de base (cartes `blue-100` / `pink-100` / `green-100` / `yellow-100`) | AVERTISSEMENT | audit.mjs n° 30 + revue visuelle | neutres riches + 1 accent ; pas de teinte Tailwind 100 posée telle quelle |
| 31 | Le livrable s'explique à son lecteur (« une page, quatre rubriques, comme la fiche 1 le demande », « à lire en vingt secondes », « les intitulés que les logiciels de tri reconnaissent ») | BLOQUANT | relecture de tout le texte rendu | le raisonnement de fabrication dans les commentaires du code, jamais dans le rendu |
| 32 | « On » pour un groupe identifiable dans un texte à la première personne (« on filme l'expert » quand c'est l'auteur et ses associés) | AVERTISSEMENT | relecture | « nous » dès que le groupe est nommable ; « on » gardé pour les tournures générales |
| 33 | Un fichier cité dans le contenu qui n'existe pas dans `public/` (cadre vide, image muette) | BLOQUANT | `audit.mjs` n° 33 de vérification des médias, avant chaque déploiement | chaque chemin vérifié ; un renommage de dossier ne se voit pas autrement |
| 34 | Surlignage tactile par défaut sur un site sombre (pavé clair à l'appui) | AVERTISSEMENT | appui tactile sur un lien, en émulation | `-webkit-tap-highlight-color: transparent` et un vrai état `:active` |
| 35 | Appel à l'action qui ne dit pas ce qu'il fait (« Solution → », « En savoir plus », « Discover », « Commencer ») | AVERTISSEMENT | `audit.mjs` n° 35, à partir de deux libellés vides distincts | un verbe et un objet : « Voir les tarifs », « Lire l'étude », « Demander un devis » |
| 36 | Titre de hero qui décrit au lieu d'affirmer (« Designed with your body's natural biological processes in mind. » plutôt que « Built around your natural biology. ») | AVERTISSEMENT | lecture humaine — **pas de détecteur**, voir la note ci-dessous | une affirmation courte et spécifique ; le détail va dans le paragraphe, pas dans le titre |
| 37 | Photo de stock de professionnels souriants (équipe en blouse, poignée de main, réunion ensoleillée) | AVERTISSEMENT | revue visuelle | une vraie photo du client, datée et créditée ; à défaut, une surface travaillée plutôt qu'une image creuse |
| 38 | Navigation cachée derrière un menu burger sur grand écran, et un seul bouton vague à la place des vrais chemins | AVERTISSEMENT | revue visuelle à 1440 px | les trois ou quatre destinations réelles visibles, et des boutons qui nomment leur destination |
| 39 | Surtitre « Lieu · Année » au-dessus d'un titre d'accueil (« France · 2026 ») | AVERTISSEMENT | `audit.mjs` n° 39, sur le littéral entier, hors ligne de droits | rien, ou une mention qui informe vraiment : une date d'événement, un statut (« Bientôt disponible ») |
| 40 | Informations de contact factices laissées en production (« 123 Main Street », « contact@example.com », « John Doe », un numéro d'exemple) | AVERTISSEMENT | `audit.mjs` n° 40, hors dossiers de test et de démonstration | les vraies coordonnées, ou aucune ; un visiteur qui tombe sur une adresse d'exemple ne revient pas |
| 41 | Formulaire qui demande plus de six champs sur une page vitrine | AVERTISSEMENT | `audit.mjs` n° 41, champs cachés et boutons exclus | le minimum pour répondre, le reste à l'étape suivante |
| 42 | Clic posé sur un `<div>` ou un `<span>` sans `role` ni `tabIndex` | AVERTISSEMENT | `audit.mjs` n° 42 | un `<button>` ou un `<a>`, qui donnent le clavier, le focus et l'annonce vocale gratuitement |
| 43 | Huit valeurs d'espacement arbitraires différentes ou plus (`mt-[13px]`, `pb-[31px]`) | AVERTISSEMENT | `audit.mjs` n° 43, à partir de huit valeurs distinctes | l'échelle d'espacement du projet ; une valeur hors échelle se justifie, dix signifient qu'il n'y a plus d'échelle |
| 44 | shadcn/ui laissé tel quel : rayons, ombres, couleurs et densité d'origine | AVERTISSEMENT | revue visuelle — **pas de détecteur** | retoucher au moins rayons, densité et couleur d'accent ; une bibliothèque non retouchée se reconnaît d'un coup d'œil |
| 45 | Mode sombre à faible contraste : gris sur gris, texte secondaire illisible | AVERTISSEMENT | mesure sur le rendu — **pas de détecteur** | mesurer chaque paire texte/fond du thème sombre, pas seulement du thème clair |
| 46 | Sur-titre décoratif en capitales espacées au-dessus d'un titre (« / LE SOUVENIR », « 01 / CRÉER ») | BLOQUANT | revue visuelle — **pas de détecteur** (retour R136, Solenna) | rien ; un libellé seulement s'il informe, en casse normale |
| 47 | Italique d'accent, ou fin de titre passée en couleur | BLOQUANT | revue visuelle ; `verifier-ton` signale `italic` dans le code (retour R136) | un titre d'une seule voix ; la hiérarchie vient de la taille |
| 48 | Phrase-formule d'affiche (punchline) qui sonne bien et n'apprend rien | AVERTISSEMENT | lecture humaine — **pas de détecteur** ; test : sonnerait-elle bien sur une affiche ? | dire ce qui se passe, ou rien |

Bloquants de cette table : 1, 4, 7, 9, 12, 15, 31, 33, et 26-27 dès que le site collecte quoi que ce soit.

## Verdict

- **Fini** = aucun **BLOQUANT** restant. Les AVERTISSEMENT sont listés dans le rapport et laissés
  au jugement d'Hugo.
- Un BLOQUANT ne se contourne que par une **dérogation explicite d'Hugo**, consignée par le skill
  dans `bonds-lock.json`, tableau `derogations`, sous la forme
  `{ "critere": "<section>/<critère court>", "raison": "...", "par": "Hugo", "le": "<ISO>" }`.
  Sans entrée de dérogation, le skill refuse de déclarer le projet fini.
- Une dérogation vaut pour une livraison : `/bonds audit` la rappelle à chaque passage et la
  repropose à la validation.
- Le rapport d'audit se termine toujours par la liste des BLOQUANT restants, leur outil de
  vérification et, s'il y en a, les dérogations actives.

**Pourquoi le n° 36 n'a pas de détecteur.** Un comptage de mots sur le `h1` a été écrit puis retiré
le 2026-10-30 : il relevait « Les pièces de votre dossier, et celles qu'un bailleur ne peut pas
demander » (Terouva, 14 mots), qui est un bon titre, et ratait « Designed with your body's natural
biological processes in mind. » (9 mots), qui est le mauvais exemple d'origine. Ce n'est pas la
longueur qui trahit, c'est le flou. Un signal se déclare manuel plutôt que d'être mécanisé de
travers : un avertissement qui crie à tort finit ignoré, et l'audit entier avec lui.
