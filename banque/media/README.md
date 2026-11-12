# Médias générés

Les images et vidéos de la banque viennent de recettes : un id, un modèle, des paramètres, un
prompt. La recette est la vraie pièce ; le fichier n'en est qu'un tirage. On peut donc régénérer,
décliner (autre format, autre saison) ou retrouver d'où vient une image six mois plus tard.

## Pourquoi on génère dans Claude chat et pas ici

Les générations illimitées de l'essai Higgsfield sont refusées depuis Claude Code. Le serveur répond
qu'elles ne sont disponibles que dans Claude chat, Claude Cowork et ChatGPT. Le compte n'a par
ailleurs aucun crédit hors essai. Le circuit est donc :

1. Ouvrir Claude chat (claude.ai) avec le connecteur Higgsfield actif.
2. Coller le contenu de `a-coller-images.md`, puis dans une autre conversation celui de
   `a-coller-videos.md`. Chaque fichier demande à Claude de lancer les recettes une par une et de
   rendre à la fin un bloc « id url ».
3. Coller ce bloc dans `a-ranger.txt`.
4. Ici : `npm run banque-media -- --ranger banque/media/a-ranger.txt` puis `npm run banque`.

Le script télécharge chaque fichier dans `media/<pack>/<id>.<ext>`, puis écrit pour le pack une
fiche (`meta.json`), une notice (`README.md`) et une planche (`demo.html`) visibles dans la galerie.

## Commandes

```bash
npm run banque-media -- --liste                  # ce qui est rangé, ce qui manque
npm run banque-media -- --prompt boucles         # régénère le message pour un ou plusieurs packs
npm run banque-media -- --ranger banque/media/a-ranger.txt --dry-run
npm run banque-media -- --ranger banque/media/a-ranger.txt --ecraser
```

`--prompt` ne liste que les recettes pas encore rangées : relancer la commande après un rangement
partiel donne le message pour ce qui reste.

## Les packs

| Pack | Modèle | Pour quoi |
|---|---|---|
| `textures` | Nano Banana Pro, 2K carré | papier, lin, béton, sable, frêne, fibre et résine, thé, laiton, cuir, grès, toile de voile, ardoise |
| `boucles` | Seedance 2.0, 720p, 8 s, sans son | fonds de hero : houle, écume, caustiques, vapeur, feuillage, carrosserie perlée, poussière d'atelier, encre, nuages, oyats, voile |
| `boucles-longues` | Seedance 2.5, 480p, 30 s | fonds très calmes où une boucle courte se verrait |
| `ambiances-metier` | Nano Banana Pro, 2K 16:9 | maquettes client : atelier de shape, maison de thé, detailing, table de terroir, voilier, ponton |
| `ambiances-verticales` | Nano Banana Pro, 2K 9:16 | versions mobile des heros, visuels de stories |
| `objets` | GPT Image 2.6, fond transparent | objets détourés pour composer un hero ou une carte produit |
| `vecteurs` | GPT Image 2.6, SVG | ornements à nettoyer puis passer en `currentColor` |
| `boucles-gif` | GPT Image 2.6, GIF 288 px | micro-illustrations d'état vide, de 404, de confirmation |

Les paramètres respectent les limites de l'essai : Nano Banana Pro jusqu'à 2K, GPT Image en qualité
« medium » et 2K, Seedance 2.0 en 720p jusqu'à 15 s, Seedance 2.5 en 480p jusqu'à 30 s.

## Avant de publier un média généré

- Une ambiance métier sert à **montrer une direction**. Sur le site livré, la vraie photo du client
  passe devant. Si une image générée reste en ligne, elle est créditée « image générée »
  (règle d'image de `docs/PAS-IA.md`).
- Images : convertir en AVIF ou WebP, réserver `width` et `height`, `loading="lazy"` hors du premier écran.
- Vidéos : recompresser (H.264, sans piste audio, moins de 2 Mo pour un hero), poster extrait de
  la première image, lecture coupée en mouvement réduit, bouton pause visible.
- Vérifier les conditions d'utilisation Higgsfield du compte au moment de la génération.

## Ajouter une recette

Éditer `recettes.json` : une entrée `{ "id", "prompt" }` dans le pack, avec au besoin `model`,
`type` ou `params` qui remplacent les valeurs `defaut` du pack. Prompts en anglais (les modèles y
répondent mieux), id en français kebab-case.
