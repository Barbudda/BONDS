---
name: banque-design
description: "Pioche dans la banque de BONDS (dossier banque/ avec thèmes de tokens, motion, composants, fonds procéduraux, médias générés) au lieu de réécrire un hero, un reveal au scroll, un menu, un grain ou une transition. Chaque pièce est un dossier vanilla à copier, réglable par variables CSS et attributs data-bq-*. À utiliser dès qu'un site a besoin d'une animation, d'une section, d'un fond, d'une palette ou d'une courbe d'easing, et avant d'écrire du CSS ou du JS d'animation à la main."
---

# Banque de design

La banque vit dans `$BONDS_HOME/banque/` (par défaut `C:\Users\hugo8\OneDrive\Desktop\BONDS\banque\`).
Elle contient des pièces finies, déjà conformes à la checklist pas-IA : on les **copie et on les
règle**, on ne les réécrit pas.

## Trouver une pièce

1. Lire `banque/registre.json` (généré) : chaque pièce a `id`, `titre`, `resume`, `tags`,
   `fichiers`, `api`, `reglages`, `reduced_motion`. Chercher par tag ou par mot du résumé.
2. Pour voir les pièces : proposer à Hugo d'ouvrir `banque/index.html` (galerie avec démos
   vivantes, sélecteur de thème, code à copier).
3. Lire le `README.md` de la pièce retenue avant de l'intégrer : balisage attendu, réglages,
   variantes, intégration React.

## L'intégrer

1. Copier les fichiers listés dans `meta.json.fichiers` dans le projet (par exemple
   `src/styles/bq/` et `public/bq/`, ou `src/lib/bq/`). Garder le nom de fichier : il permet de
   retrouver la source.
2. Poser le balisage du README. Régler par variables `--bq-<nom>-*` et attributs `data-bq-*`
   plutôt qu'en modifiant le code de la pièce.
3. Brancher les variables du contrat (`--c-fond`, `--c-accent`, `--f-titre`, `--ease-sortie`…)
   sur le `DESIGN.md` du projet : soit en copiant un thème de `banque/tokens/<slug>/tokens.css`,
   soit en définissant ces variables avec les valeurs du projet. Sans elles, chaque pièce tombe sur
   ses replis, cohérents mais génériques.
4. En React ou Next : `useEffect(() => { const r = window.BQ.<nom>.init(ref.current); return () => r.destroy(); }, [])`,
   ou transformer l'IIFE en module (`export { init }`), comme indiqué dans chaque README.
5. Écrire dans `DESIGN.md` du projet quelles pièces viennent de la banque (id) : c'est ce qui
   permet de remonter un correctif dans la banque plus tard.

## Règles

- Ne pas empiler : une pièce de motion par intention (une entrée de section, un effet de survol
  signature, une transition). La banque n'est pas une liste de courses.
- Garder le repli `prefers-reduced-motion` de chaque pièce ; ne jamais le supprimer.
- Médias de `banque/media/` : des ambiances pour maquettes. Sur un site livré, la vraie photo
  du client passe devant, ou l'image est créditée « image générée ».
- Une pièce corrigée ou améliorée dans un projet repart dans la banque (même id), puis
  `npm run banque` dans BONDS. Une pièce qui a tourné dans un site livré passe `statut: "vérifié"`.
- Ajouter une pièce : suivre `banque/CONVENTIONS.md` et partir du gabarit `motion/reveal-au-scroll`.
