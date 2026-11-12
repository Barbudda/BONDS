# Thème Thé vert

## Ce que ça fait

Thème de maison de thé : papier de riz en fond, vert matcha profond pour le texte, un seul accent laque rouge à employer avec parcimonie. Cormorant Garamond porte de très grands titres fins, en romain ou en italique, et Zen Kaku Gothic New un texte calme au grand interlignage. Les courbes, les durées, les rayons et les ombres sont réglés pour aller avec.

## Quand s'en servir / quand l'éviter

- Oui : maison de thé, boutique d'objets, céramiste, librairie, lieu de soin, tout site lent où le texte compte autant que l'image.
- Non : interface dense, boutique à forte rotation de promotions, petits titres (Cormorant a un œil réduit et des déliés fins : en dessous de 24 px, passez les titres en `--f-texte`).

L'échelle typographique est plus grande que dans les autres thèmes (titre d'accueil jusqu'à 10,5 rem) pour compenser le petit œil de Cormorant, et l'échelle d'espacement est élargie à partir de `--e-4` (18, 28, 48, 80, 128, 192 px) : le thème respire davantage.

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
  font-weight: 500;
  line-height: var(--lh-serre);
  letter-spacing: var(--ls-titre);
}
:focus-visible { outline: 2px solid var(--c-focus); outline-offset: 3px; }
```

Polices : Cormorant Garamond pour les titres, Zen Kaku Gothic New pour le texte, DM Mono pour les légendes et le code. Elles arrivent par la ligne `@import` en tête du fichier. `tokens.json` reprend les mêmes valeurs à plat, pour Figma (plugin de variables) ou pour `theme.extend` de Tailwind.

## Réglages

Toutes les variables du contrat sont définies sur `:root`. Modifiez la valeur dans `tokens.css`, les pièces suivent.

| Variable | Valeur | Rôle |
|---|---|---|
| **Couleurs** | | |
| `--c-fond` | `#eff0e4` | fond de page |
| `--c-surface` | `#e4e6d6` | carte, panneau, champ |
| `--c-surface-2` | `#d7dbc8` | relief, survol |
| `--c-texte` | `#1f3324` | texte principal |
| `--c-texte-doux` | `#4f5e4c` | texte secondaire, légendes |
| `--c-trait` | `#c9cdb8` | bordures, séparateurs |
| `--c-accent` | `#a3271f` | l'unique accent |
| `--c-accent-texte` | `#f6efe4` | texte posé sur l'accent |
| `--c-accent-doux` | `#ecd3c8` | badge, surlignage |
| `--c-focus` | `#3f6b2f` | anneau de focus |
| **Typographie** | | |
| `--f-titre` | `"Cormorant Garamond", "Iowan Old Style", Georgia, serif` | titres |
| `--f-texte` | `"Zen Kaku Gothic New", "Hiragino Sans", system-ui, sans-serif` | texte courant |
| `--f-mono` | `"DM Mono", ui-monospace, monospace` | légendes, code |
| `--t-xs` | `0.75rem` | mentions |
| `--t-s` | `0.875rem` | légendes, boutons |
| `--t-m` | `1rem` | texte courant |
| `--t-l` | `clamp(1.2rem, 1.05rem + 0.5vw, 1.45rem)` | chapô |
| `--t-xl` | `clamp(1.6rem, 1.3rem + 1.2vw, 2.3rem)` | intertitre |
| `--t-2xl` | `clamp(2.2rem, 1.6rem + 2.4vw, 3.7rem)` | titre de section |
| `--t-3xl` | `clamp(3rem, 2rem + 4.2vw, 5.8rem)` | grand titre |
| `--t-hero` | `clamp(3.8rem, 2rem + 8vw, 10.5rem)` | titre d'accueil |
| `--lh-serre` | `1.02` | interlignage des titres |
| `--lh-texte` | `1.75` | interlignage du texte |
| `--ls-titre` | `-0.012em` | approche des titres |
| **Espace et forme** | | |
| `--e-1` | `4px` | espacement |
| `--e-2` | `8px` | espacement |
| `--e-3` | `12px` | espacement |
| `--e-4` | `18px` | espacement |
| `--e-5` | `28px` | espacement |
| `--e-6` | `48px` | espacement |
| `--e-7` | `80px` | espacement |
| `--e-8` | `128px` | espacement |
| `--e-9` | `192px` | espacement |
| `--r-s` | `1px` | rayon des badges |
| `--r-m` | `2px` | rayon des boutons et champs |
| `--r-l` | `4px` | rayon des cartes |
| `--ombre-s` | `0 1px 1px rgb(31 51 36 / 0.07)` | ombre d'un champ |
| `--ombre-m` | `0 10px 30px -14px rgb(31 51 36 / 0.2)` | ombre d'une carte posée |
| `--largeur-max` | `1160px` | largeur du contenu |
| `--gouttiere` | `clamp(20px, 5vw, 72px)` | marge latérale |
| **Mouvement** | | |
| `--ease-sortie` | `cubic-bezier(0.33, 1, 0.68, 1)` | entrées |
| `--ease-entree` | `cubic-bezier(0.4, 0, 0.7, 0.2)` | sorties |
| `--ease-entree-sortie` | `cubic-bezier(0.45, 0, 0.25, 1)` | déplacements |
| `--ease-ressort` | `linear(0, 0.026 3%, 0.103 6.5%, 0.…)` | rebond léger |
| `--d-rapide` | `220ms` | survol, focus |
| `--d-moyen` | `380ms` | menus, onglets |
| `--d-lent` | `720ms` | panneaux, entrées |
| `--d-tres-lent` | `1300ms` | entrées de section |

### Contrastes calculés

Rapports WCAG 2 calculés sur les valeurs ci-dessus (la planche `demo.html` les recalcule en direct).

| Paire | Rapport | Verdict |
|---|---|---|
| `--c-texte` sur `--c-fond` | 11,72:1 | AAA |
| `--c-texte-doux` sur `--c-fond` | 6,01:1 | AA |
| `--c-texte-doux` sur `--c-surface` | 5,46:1 | AA |
| `--c-texte-doux` sur `--c-surface-2` | 4,89:1 | AA |
| `--c-accent-texte` sur `--c-accent` | 6,41:1 | AA |
| `--c-texte` sur `--c-accent-doux` | 9,45:1 | AAA |
| `--c-accent` en texte sur `--c-fond` | 6,37:1 | AA, utilisable en texte |
| `--c-focus` sur `--c-fond` | 5,44:1 | conforme (3:1 requis pour un élément graphique) |

La laque rouge donne 6,37:1 sur le fond : lisible en texte, mais elle perd son sens si elle est partout. Une occurrence par écran (un sceau, un bouton, un filet) suffit.

`--c-trait` n'est pas une couleur de texte : c'est un filet décoratif, à doubler d'un autre indice (fond, étiquette) quand une bordure porte seule une information, par exemple le contour d'un champ.

## Variantes

- **Variante sombre** : `data-theme="sombre"` sur `<html>` bascule toute la page, sur une `<section>` seulement ce bloc (donnez-lui alors `background: var(--c-fond); color: var(--c-texte);`). Seules les couleurs et les ombres changent. Contrastes de la variante :

| Paire | Rapport | Verdict |
|---|---|---|
| `--c-texte` sur `--c-fond` | 12,14:1 | AAA |
| `--c-texte-doux` sur `--c-fond` | 6,63:1 | AA |
| `--c-texte-doux` sur `--c-surface` | 5,74:1 | AA |
| `--c-texte-doux` sur `--c-surface-2` | 4,85:1 | AA |
| `--c-accent-texte` sur `--c-accent` | 5,16:1 | AA |
| `--c-texte` sur `--c-accent-doux` | 10,32:1 | AAA |
| `--c-accent` en texte sur `--c-fond` | 4,10:1 | grands textes seulement |
| `--c-focus` sur `--c-fond` | 9,12:1 | conforme (3:1 requis pour un élément graphique) |

- **Changer l'accent** : remplacez `--c-accent`, `--c-accent-texte` et `--c-accent-doux` ensemble, puis rouvrez `demo.html` : le nuancier recalcule les rapports de contraste.
- **Graisse des titres** : le contrat n'a pas de variable de graisse. La planche compose les titres en 500, c'est la valeur conseillée pour Cormorant Garamond.

## Accessibilité et mouvement réduit

Texte principal, texte doux et texte sur accent passent tous AA (4,5:1) sur leurs fonds, voir le tableau. Mouvement lent et sans à-coup : sortie de type cubique, durées allongées (220, 380, 720, 1300 ms, au-dessus des repères du contrat, c'est voulu), ressort qui ne dépasse que de 1,5 %. Le thème ne déclenche aucune animation par lui-même : chaque pièce qui lit `--ease-*` et `--d-*` gère son propre repli `prefers-reduced-motion`. Dans la planche, avec « réduire les animations » activé, les pastilles changent de place sans transition et une note le signale.

`--ease-ressort` est une fonction `linear()` (Chrome 113, Firefox 112, Safari 17.2). Un navigateur plus ancien ignore la déclaration qui l'utilise : prévoyez une ligne de repli avant, par exemple `transition-timing-function: var(--ease-sortie);` puis la ligne avec le ressort.

## Performance

Le fichier pèse 2,8 ko et ne contient que des déclarations de variables. Le seul coût réel est celui des polices : `@import` bloque le rendu le temps d'aller chercher la feuille Google Fonts. En production, remplacez-le par deux `<link rel="preconnect">` et un `<link rel="stylesheet">` dans le `<head>`, ou hébergez les fichiers vous-même (obligatoire si le client ne veut aucun appel à Google, question de RGPD), et ne gardez que les graisses réellement utilisées.

## Avec React / Next.js

Importez le fichier une fois, dans le layout racine, après avoir supprimé sa ligne `@import` : `next/font` héberge les polices et évite l'appel à Google.

```jsx
// app/layout.jsx
import { Cormorant_Garamond, Zen_Kaku_Gothic_New } from "next/font/google";
import "./tokens.css";

const a = Cormorant_Garamond({ subsets: ["latin"], variable: "--police-titre" });
const b = Zen_Kaku_Gothic_New({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--police-texte" });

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
  --f-titre: var(--police-titre), "Iowan Old Style", Georgia, serif;
  --f-texte: var(--police-texte), "Hiragino Sans", system-ui, sans-serif;
}
```

Avec Tailwind, `tokens.json` se lit dans la configuration : `const t = require("./tokens.json").tokens;` puis `colors: { fond: t["c-fond"], texte: t["c-texte"], accent: t["c-accent"] }`.
