# La banque

La réserve de design, de motion et de fonds dans laquelle les sites piochent. Chaque pièce est un
dossier qui s'ouvre seul en double-clic, se règle par variables CSS et attributs `data-bq-*`, et se
copie telle quelle dans un projet. Rien à installer, rien à compiler.

## S'en servir

1. Ouvrir `banque/index.html` dans le navigateur (double-clic suffit).
2. Filtrer par catégorie ou chercher (« scroll », « curseur », « hero », « grain »). Le sélecteur
   « Thème des aperçus » ré-habille toutes les démos avec un thème de `tokens/`.
3. Ouvrir une pièce : démo vivante en bureau, tablette ou mobile, notice, code à copier, réglages.
4. Copier le dossier de la pièce (ou seulement ses `.css` / `.js`) dans le projet, et le balisage
   donné dans la notice.

**Composer.** On ne recopie pas un gabarit : on prend des bouts de plusieurs pièces. Les
gabarits (`gabarits/`) sont des pages entières faites uniquement de pièces de la banque, pour
montrer comment elles se combinent ; chaque fiche dit ce qu'elle « assemble » et où une pièce est
« utilisée ». Dans la galerie, « Ajouter à ma composition » sur chaque pièce retenue, puis la
commande proposée copie le tout dans le projet :

```bash
npm run banque-composer -- --pieces motion/scene-epinglee,composants/points-chauds --vers ../MonProjet/public/bq --assembler
```

**Avec les photos du projet.** Le bouton « Essayer avec mes photos » de la galerie (ou « Mes
photos » dans la barre d'une démo) remplit toutes les démos avec vos photos, réparties selon leur
orientation. Elles restent dans le navigateur, rien n'est envoyé ni copié. Toutes les pièces qui
montrent un visuel prennent une vraie `<img>`, `<picture>` ou `<video>` : cadrage par point
d'intérêt, ratio réservé, voile qui s'adapte à une photo claire ou sombre, crédit. Le détail est
dans la section « Contrat photo » de `CONVENTIONS.md` et dans `composants/photo`.

Pour un nouveau site, l'ordre qui marche : un thème de `tokens/` (ou ses valeurs recopiées dans le
`DESIGN.md` du projet), puis les composants, puis le motion, puis un fond si la page en a besoin.

## Ce qu'il y a dedans

| Dossier | Contenu |
|---|---|
| `tokens/` | thèmes complets au même contrat de variables, plus une bibliothèque de courbes |
| `motion/` | scroll, texte, survol, curseur, transitions de page, chargement |
| `composants/` | heros, navigation, pied de page, galerie, formulaire, FAQ, prestations… |
| `fonds/` | grain, papier, caustiques, houle, courbes de niveau, dégradé maillé, tramage, ASCII… |
| `media/` | recettes Higgsfield et médias générés (voir `media/README.md`) |

Toutes les pièces parlent le même contrat de variables (`--c-accent`, `--f-titre`, `--ease-sortie`…) :
changer de thème change tout, sans toucher aux pièces. Le contrat et les règles d'écriture d'une
pièce sont dans `CONVENTIONS.md`.

## Maintenance

```bash
npm run banque           # valide toutes les fiches et régénère registre.js (lu par la galerie)
npm run banque -- --check
npm run banque-media -- --liste
```

`registre.js` et `registre.json` sont générés : ne jamais les éditer à la main. Une pièce dont la
fiche est invalide est écartée du registre et signalée.

Une pièce naît `non-testé`. Elle passe `vérifié` dans son `meta.json` quand elle a tourné dans un
vrai site livré, et le retour éventuel part dans `docs/RETOURS.md`.
