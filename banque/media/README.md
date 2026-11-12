# Médias générés

Le but : profiter de l'essai Higgsfield pour constituer une réserve d'images et de vidéos qui
restera utilisable **après** l'essai. Tout ce qui est rangé ici est un fichier local, versionné
avec BONDS : il ne dépend plus de Higgsfield une fois téléchargé.

Chaque média garde sa recette (id, modèle, paramètres, prompt). Après l'essai, les prompts restent
valables : ils sont écrits en anglais, sans syntaxe propre à Higgsfield, et se recollent dans
n'importe quel générateur d'images ou de vidéos pour décliner ou refaire un visuel.

## Avant le 14 novembre : générer et ranger

Les générations illimitées de l'essai sont refusées depuis Claude Code. Elles ne marchent que dans
Claude chat, Claude Cowork et ChatGPT. Le circuit :

1. Ouvrir Claude chat (claude.ai) avec le connecteur Higgsfield actif.
2. **Une conversation par lot.** Coller le contenu de `lots/lot-01.md`. Claude lance les
   recettes, une vidéo et des images en parallèle, puis rend un bloc « id url ».
3. Coller ce bloc dans `a-ranger.txt` et ranger **tout de suite** : les liens de Higgsfield
   pointent vers un stockage distant qui ne restera pas forcément accessible après l'essai.
   ```bash
   npm run banque-media -- --ranger banque/media/a-ranger.txt
   ```
4. Vider `a-ranger.txt`, passer au lot suivant.
5. À la fin, ou entre deux sessions :
   ```bash
   npm run banque
   ```

Compter environ 15 à 25 minutes par lot, surtout pour les vidéos. Les 13 lots tiennent en une
journée en les enchaînant. Si le temps manque, l'ordre des lots n'a pas d'importance : chacun
mélange vidéos et images de packs différents.

Après un rangement partiel, `npm run banque-media -- --lots` recrée les lots avec seulement ce
qui reste à générer. Les recettes échouées y reviennent d'elles-mêmes.

## Commandes

```bash
npm run banque-media -- --liste                  # ce qui est rangé, ce qui manque
npm run banque-media -- --lots                   # recrée media/lots/ avec ce qui reste (12 par lot)
npm run banque-media -- --lots 8                 # lots plus petits si une conversation coupe
npm run banque-media -- --prompt studio,objets   # message pour des packs précis
npm run banque-media -- --ranger banque/media/a-ranger.txt --dry-run
```

## Les packs (154 recettes, dont 28 vidéos)

| Pack | Modèle et format | Pour quoi |
|---|---|---|
| `textures` (24) | Nano Banana Pro, 2K carré, sans raccord | papier, lin, béton, sable, frêne, fibre et résine, thé, laiton, cuir, grès, toile, ardoise, terrazzo, kraft, liège, chaux, bois flotté, inox, céramique, néoprène, cire, washi, granit, velours |
| `studio` (10) | Nano Banana Pro, 2K 16:9 | fonds de studio papier aux couleurs des 7 thèmes de `tokens/`, plus terracotta, olive, laiton : on y pose un objet détouré |
| `objets` (16) | GPT Image 2.6, fond transparent | objets détourés par métier : planche, dérive, pain de mousse, théière, bol à matcha, flacon, microfibre, coing, vin, pain, miel, lanterne, barre… |
| `ambiances-metier` (26) | Nano Banana Pro, 2K 16:9 | vue large, détail et ambiance pour l'atelier de shape, la maison de thé, le detailing, le restaurant de terroir, le nautisme, la boutique, l'artisan, le studio |
| `ambiances-verticales` (12) | Nano Banana Pro, 2K 9:16 | heros mobiles et stories, haut de l'image laissé libre pour le texte |
| `macro` (12) | Nano Banana Pro, 2K 4:5 | gros plans de matière pour cartes et sections savoir-faire, sans visage |
| `paysages` (10) | Nano Banana Pro, 2K 21:9 | bandeaux larges : flysch, plage, port basque, dunes, pins, Pyrénées, vignes, rade |
| `boucles` (23) | Seedance 2.0, 720p, 8 s, sans son | fonds de hero : houle, écume, caustiques, vapeur, feuillage, carrosserie perlée, pluie, feu, mousse de lavage, vague, infusion, coucher de soleil… |
| `boucles-longues` (5) | Seedance 2.5, 480p, 30 s | fonds très calmes où une boucle de 8 s se verrait |
| `vecteurs` (10) | GPT Image 2.6, SVG | ornements au trait : vagues, rose des vents, feuille de thé, coing, voilier, planche, ancre, montagnes |
| `boucles-gif` (6) | GPT Image 2.6, GIF 288 px | micro-illustrations : chargement, succès, état vide, 404 |

Les paramètres respectent les limites de l'essai : Nano Banana Pro jusqu'à 2K, GPT Image en qualité
« medium » et 2K, Seedance 2.0 en 720p jusqu'à 15 s, Seedance 2.5 en 480p jusqu'à 30 s.

## Après l'essai

- Les médias rangés sont dans `media/<pack>/`, avec une planche `demo.html` par pack visible dans
  la galerie (`banque/index.html`, catégorie Médias).
- Pour un nouveau visuel du même esprit : reprendre le prompt de la recette voisine dans
  `recettes.json`, changer le sujet, garder la fin (`style_commun`), et le passer dans le
  générateur disponible à ce moment-là. Le ranger à la main dans le pack, puis
  `npm run banque`.
- Les fonds procéduraux de `banque/fonds/` (grain, papier, caustiques, houle, fumée…) couvrent
  sans aucun générateur une bonne partie des besoins en textures et en ambiances animées.

## Avant de publier un média généré

- Une ambiance métier sert à **montrer une direction**. Sur le site livré, la vraie photo du client
  passe devant. Si une image générée reste en ligne, elle est créditée « image générée »
  (règle d'image de `docs/PAS-IA.md`).
- Images : convertir en AVIF ou WebP (squoosh.app), réserver `width` et `height`, `loading="lazy"`
  hors du premier écran.
- Vidéos : recompresser (HandBrake, H.264, CRF 26, sans piste audio, moins de 2 Mo pour un hero),
  extraire un poster, couper la lecture en mouvement réduit, bouton pause visible
  (`composants/hero-plein-cadre`).
- Vérifier les conditions d'utilisation Higgsfield du compte au moment de la génération et les
  garder avec les fichiers.

## Ajouter une recette

Éditer `recettes.json` : une entrée `{ "id", "prompt" }` dans le pack, avec au besoin `model`,
`type` ou `params` qui remplacent les valeurs `defaut` du pack. Prompts en anglais, id en
français kebab-case, puis `npm run banque-media -- --lots`.
