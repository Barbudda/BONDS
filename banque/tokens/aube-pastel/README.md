# Thème Aube pastel

## Ce que ça fait

Thème complet qui définit toutes les variables du contrat : papier rose d'aube en fond, surfaces pêche et lilas poudrés, encre prune pour le texte, un seul accent rose ancien. Bodoni Moda, une didone à forts contrastes, porte les titres ; Hanken Grotesk le texte. Les ombres sont teintées de prune et les rayons de carte généreux, pour des décors en couches et des images détourées qui flottent.

## Quand s'en servir / quand l'éviter

- Oui : mondes oniriques, récit au scroll sur ciel d'aube, soin et bien-être, fleuriste, parfumeur, papeterie, édition, portfolio d'illustration.
- Non : interface dense ou technique ; photos très saturées ou froides (le fond rosé les fait virer) ; marque qui veut du contraste dur. Les déliés très fins de Bodoni Moda demandent de grands corps : pas de titre sous 1,4rem.

## Intégration

Copiez `tokens.css` dans le projet et chargez-le avant toute pièce de la banque :

```html
<link rel="stylesheet" href="tokens.css">
```

Puis posez la base sur `body` (le thème ne stylise aucun élément, il ne fait que déclarer des variables) :

```css
body {
  margin: 0;
  background: var(--c-fond);
  color: var(--c-texte);
  font: 400 var(--t-m) / var(--lh-texte) var(--f-texte);
}
h1, h2, h3 {
  font-family: var(--f-titre);
  font-weight: 400;
  line-height: var(--lh-serre);
  letter-spacing: var(--ls-titre);
}
:focus-visible { outline: 2px solid var(--c-focus); outline-offset: 3px; }
```

Polices : Bodoni Moda pour les titres, Hanken Grotesk pour le texte, Spline Sans Mono pour les données et les légendes. Elles arrivent par la ligne `@import` en tête du fichier. `tokens.json` reprend les mêmes valeurs à plat, pour Figma (plugin de variables) ou pour `theme.extend` de Tailwind.

Dans la banque, toute démo s'habille avec ce thème en ajoutant `?theme=aube-pastel` à son adresse.

## Réglages

Toutes les variables du contrat sont définies sur `:root`. Modifiez la valeur dans `tokens.css`, les pièces suivent.

| Variable | Valeur | Rôle |
|---|---|---|
| **Couleurs** | | |
| `--c-fond` | `#f6eee9` | fond de page |
| `--c-surface` | `#f0e2de` | carte, panneau, champ |
| `--c-surface-2` | `#e6dae6` | relief, survol |
| `--c-texte` | `#2b2433` | texte principal |
| `--c-texte-doux` | `#62566b` | texte secondaire, légendes |
| `--c-trait` | `#dccdd3` | bordures, séparateurs |
| `--c-accent` | `#9a4764` | l'unique accent |
| `--c-accent-texte` | `#fdf5f1` | texte posé sur l'accent |
| `--c-accent-doux` | `#f4d6d4` | fond de badge, surlignage |
| `--c-focus` | `#2f5a9e` | anneau de focus |
| **Typographie** | | |
| `--f-titre` | `"Bodoni Moda", "Bodoni MT", Didot, Georgia, serif` | titres |
| `--f-texte` | `"Hanken Grotesk", system-ui, sans-serif` | texte courant |
| `--f-mono` | `"Spline Sans Mono", ui-monospace, monospace` | données, légendes, code |
| `--t-xs` | `0.75rem` | corps xs |
| `--t-s` | `0.875rem` | corps s |
| `--t-m` | `1rem` | corps m |
| `--t-l` | `clamp(1.125rem, 1rem + 0.4vw, 1.3rem)` | corps l |
| `--t-xl` | `clamp(1.4rem, 1.2rem + 0.9vw, 1.9rem)` | corps xl |
| `--t-2xl` | `clamp(1.9rem, 1.5rem + 1.8vw, 3rem)` | corps 2xl |
| `--t-3xl` | `clamp(2.6rem, 1.9rem + 3.2vw, 4.6rem)` | corps 3xl |
| `--t-hero` | `clamp(3.2rem, 2rem + 6vw, 8rem)` | corps hero |
| `--lh-serre` | `1.02` | interlignage des titres |
| `--lh-texte` | `1.55` | interlignage du texte |
| `--ls-titre` | `-0.015em` | approche des titres |
| **Espace et forme** | | |
| `--e-1` | `4px` | espacement |
| `--e-2` | `8px` | espacement |
| `--e-3` | `12px` | espacement |
| `--e-4` | `16px` | espacement |
| `--e-5` | `24px` | espacement |
| `--e-6` | `40px` | espacement |
| `--e-7` | `64px` | espacement |
| `--e-8` | `104px` | espacement |
| `--e-9` | `160px` | espacement |
| `--r-s` | `2px` | rayon des badges |
| `--r-m` | `4px` | rayon des boutons et champs |
| `--r-l` | `20px` | rayon des cartes |
| `--ombre-s` | `0 1px 2px rgb(43 36 51 / 0.07)` | ombre d'un champ |
| `--ombre-m` | `0 14px 40px -16px rgb(84 52 82 / 0.28)` | ombre d'une carte posée |
| `--largeur-max` | `1240px` | largeur du contenu |
| `--gouttiere` | `clamp(16px, 4vw, 48px)` | marge latérale |
| **Mouvement** | | |
| `--ease-sortie` | `cubic-bezier(0.16, 1, 0.3, 1)` | entrées |
| `--ease-entree` | `cubic-bezier(0.7, 0, 0.84, 0)` | sorties |
| `--ease-entree-sortie` | `cubic-bezier(0.65, 0, 0.35, 1)` | déplacements |
| `--ease-ressort` | `linear(0, 0.18 7%, 0.66 18%, 0.94 …)` | rebond léger |
| `--d-rapide` | `160ms` | survol, focus |
| `--d-moyen` | `280ms` | menus, onglets |
| `--d-lent` | `560ms` | panneaux, entrées |
| `--d-tres-lent` | `1000ms` | entrées de section |

### Contrastes calculés

Rapports WCAG 2 calculés sur les valeurs ci-dessus (la planche `demo.html` les recalcule en direct).

| Paire | Rapport | Verdict |
|---|---|---|
| `--c-texte` sur `--c-fond` | 13,06:1 | AAA |
| `--c-texte-doux` sur `--c-fond` | 5,98:1 | AA |
| `--c-texte-doux` sur `--c-surface` | 5,43:1 | AA |
| `--c-texte-doux` sur `--c-surface-2` | 5,07:1 | AA |
| `--c-accent-texte` sur `--c-accent` | 5,64:1 | AA |
| `--c-texte` sur `--c-accent-doux` | 10,99:1 | AAA |
| `--c-accent` en texte sur `--c-fond` | 5,30:1 | AA |
| `--c-accent` en texte sur `--c-surface` | 4,81:1 | AA |
| `--c-focus` sur `--c-fond` | 5,96:1 | conforme (3:1 requis pour un élément graphique) |

Le rose ancien passe AA en couleur de texte sur le fond et sur `--c-surface`. Les pastels (surfaces, accent doux) ne portent jamais de texte clair : toujours `--c-texte` dessus.

`--c-trait` n'est pas une couleur de texte : c'est un filet décoratif, à doubler d'un autre indice (fond, étiquette) quand une bordure porte seule une information, par exemple le contour d'un champ.

## Variantes

- Pas de variante sombre fournie. Pour une section sombre, inversez localement : `--c-fond: #2b2433`, `--c-texte: #f6eee9`, puis recalculez le contraste de `--c-texte-doux` (la planche le fait pour vous si vous modifiez `tokens.css`).
- **Changer l'accent** : remplacez `--c-accent`, `--c-accent-texte` et `--c-accent-doux` ensemble, puis rouvrez `demo.html` : le nuancier recalcule les rapports de contraste.
- **Graisse des titres** : le contrat n'a pas de variable de graisse ; la planche compose les titres en 400. Bodoni Moda supporte 400 à 900 et l'italique ; l'italique en 400 est fait pour un mot mis en valeur dans un titre.

## Accessibilité et mouvement réduit

Texte principal, texte doux et texte sur accent passent tous AA (4,5:1) sur leurs fonds, voir le tableau. Courbes franches et durées de référence du contrat. Le ressort dépasse de 6 %. Le thème ne déclenche aucune animation par lui-même : chaque pièce qui lit `--ease-*` et `--d-*` gère son propre repli `prefers-reduced-motion`. Dans la planche, avec « réduire les animations » activé, les pastilles changent de place sans transition et une note le signale.

`--ease-ressort` est une fonction `linear()` (Chrome 113, Firefox 112, Safari 17.2). Un navigateur plus ancien ignore la déclaration qui l'utilise : prévoyez une ligne de repli avant, par exemple `transition-timing-function: var(--ease-sortie);` puis la ligne avec le ressort.

## Performance

Le fichier ne contient que des déclarations de variables. Le seul coût réel est celui des polices : `@import` bloque le rendu le temps d'aller chercher la feuille Google Fonts. En production, remplacez-le par deux `<link rel="preconnect">` et un `<link rel="stylesheet">` dans le `<head>`, ou hébergez les fichiers vous-même (obligatoire si le client ne veut aucun appel à Google, question de RGPD), et ne gardez que les graisses réellement utilisées.

## Avec React / Next.js

Importez le fichier une fois, dans le layout racine, après avoir supprimé sa ligne `@import` : `next/font` héberge les polices et évite l'appel à Google.

```jsx
// app/layout.jsx
import { Bodoni_Moda, Hanken_Grotesk } from "next/font/google";
import "./tokens.css";

const a = Bodoni_Moda({ subsets: ["latin"], variable: "--police-titre" });
const b = Hanken_Grotesk({ subsets: ["latin"], variable: "--police-texte" });

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={a.variable + " " + b.variable}>
      <body>{children}</body>
    </html>
  );
}
```

Dans `tokens.css`, branchez alors les familles sur ces variables :

```css
:root {
  --f-titre: var(--police-titre), "Bodoni MT", Didot, Georgia, serif;
  --f-texte: var(--police-texte), system-ui, sans-serif;
}
```

Avec Tailwind, `tokens.json` se lit dans la configuration : `const t = require("./tokens.json").tokens;` puis `colors: { fond: t["c-fond"], texte: t["c-texte"], accent: t["c-accent"] }`.
