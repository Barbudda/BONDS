# ADR 0002 — La banque de design, de motion et de fonds

- **Statut** : Accepté
- **Date** : 2026-11-12
- **Contexte** : demande d'Hugo du 2026-11-12, « une banque de designs et d'animations que je
  pourrais utiliser pour mes sites webs ; design, motion, animation ; tout doit être réplicable et
  modifiable », lancée pendant l'essai de trois jours de Higgsfield.

## Le problème

BONDS outille les sessions (skills, agents, MCP) mais ne contient aucune pièce de code visuelle
prête à poser. Chaque site refait donc son hero, son reveal au scroll, son grain, son menu, avec
le risque de retomber sur les défauts que `docs/PAS-IA.md` énumère. Les skills disent comment bien
faire ; il manquait des exemples finis, déjà conformes, à copier.

## Décisions

1. **Un dossier `banque/` à la racine**, hors de `core/` et `annexe/`. Les pièces ne sont pas des
   assets injectables (on ne les installe pas dans `.claude/`) : elles se copient dans le code d'un
   site. Le manifeste `bonds.manifest.json` ne les indexe pas ; elles ont leur propre registre.
2. **Une pièce = un dossier autonome** (`demo.html`, `.css`, `.js`, `README.md`, `meta.json`), en
   HTML/CSS/JS vanilla, sans dépendance par défaut, qui s'ouvre en `file://`. Raison : copiable dans
   n'importe quelle stack (site statique, Astro, Next) et lisible sans outil.
3. **Un contrat de variables commun** (`--c-*`, `--f-*`, `--t-*`, `--e-*`, `--ease-*`, `--d-*`)
   que chaque thème de `tokens/` définit et que chaque pièce lit avec repli. Changer de thème
   ré-habille tout. Écrit dans `banque/CONVENTIONS.md`.
4. **Une API JS commune** : `window.BQ.<nom>.init(racine, options) -> { destroy }`, auto-init sur
   `data-bq-<nom>`. `destroy` est obligatoire pour les SPA.
5. **Registre généré** par `scripts/banque.mjs` (`npm run banque`) : valide les fiches, refuse
   Lorem Ipsum et polices par défaut, signale tirets cadratins et emojis, et écrit `registre.js`
   que la galerie `banque/index.html` lit sans serveur. Même règle que le manifeste : jamais édité à
   la main.
6. **Les médias générés sont une réserve pour l'après-essai.** Hugo ne gardera pas Higgsfield :
   l'essai sert à constituer un stock de fichiers locaux, versionnés avec BONDS. Chaque fichier
   garde sa recette (`banque/media/recettes.json` : modèle, paramètres, prompt) ; les prompts,
   écrits sans syntaxe propre à Higgsfield, se recollent plus tard dans un autre générateur.
   `scripts/banque-media.mjs` découpe les recettes en lots d'une conversation Claude chat et range
   les liens dès leur retour, avant qu'ils n'expirent.
7. **Un skill core `banque-design`** apprend aux sessions des projets à chercher dans le registre,
   copier une pièce et la régler, au lieu de la réécrire.

## Ce qui a été constaté pendant la mise en place

- Higgsfield refuse les générations illimitées de l'essai depuis Claude Code (« disponibles dans
  Claude chat, Claude Cowork, ChatGPT ») et le compte n'a aucun crédit hors essai. Les médias ne
  peuvent donc pas être générés depuis une session Claude Code : le circuit passe par Claude chat
  puis `banque-media --ranger`. Les fonds procéduraux (`banque/fonds/`) couvrent en code une bonne
  part de ce qu'auraient apporté des textures et des boucles vidéo.
- Les pièces ont été écrites en parallèle par des sous-agents sur des dossiers disjoints, à partir
  d'une pièce gabarit (`motion/reveal-au-scroll`) et de `CONVENTIONS.md`.

## Conséquences

- Une pièce naît `non-testé` et passe `vérifié` quand elle a tourné dans un site livré.
- Toute nouvelle pièce passe `npm run banque` sans erreur.
- `scripts/equip.mjs` n'est pas modifié : la banque ne s'injecte pas, elle se consulte.
