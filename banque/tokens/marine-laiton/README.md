# Thème Marine laiton

## Ce que ça fait

Thème nautique : blanc cassé de voile en fond, bleu marine pour le texte, un seul accent laiton, celui de l'accastillage. Libre Caslon Display donne des titres de plaque gravée, Libre Franklin un texte sobre de carnet de bord. Les courbes, les durées, les rayons et les ombres sont réglés pour aller avec.

## Quand s'en servir / quand l'éviter

- Oui : chantier naval, loueur de voiliers, école de croisière, voilerie, shipchandler, capitainerie.
- Non : site où l'accent doit servir de couleur de lien dans le texte (le laiton n'y est pas lisible sur fond clair), titres en petit corps (Caslon Display est dessinée pour les grandes tailles : en dessous de 28 px, passez en `--f-texte`).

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

Polices : Libre Caslon Display pour les titres, Libre Franklin pour le texte, IBM Plex Mono pour les légendes et le code. Elles arrivent par la ligne `@import` en tête du fichier. `tokens.json` reprend les mêmes valeurs à plat, pour Figma (plugin de variables) ou pour `theme.extend` de Tailwind.

## Réglages

Toutes les variables du contrat sont définies sur `:root`. Modifiez la valeur dans `tokens.css`, les pièces suivent.

| Variable | Valeur | Rôle |
|---|---|---|
| **Couleurs** | | |
| `--c-fond` | `#f1f1ea` | fond de page |
| `--c-surface` | `#e6e6dc` | carte, panneau, champ |
| `--c-surface-2` | `#d9dacf` | relief, survol |
| `--c-texte` | `#14233f` | texte principal |
| `--c-texte-doux` | `#4a556b` | texte secondaire, légendes |
| `--c-trait` | `#c9cabd` | bordures, séparateurs |
| `--c-accent` | `#b08a3a` | l'unique accent |
| `--c-accent-texte` | `#14233f` | texte posé sur l'accent |
| `--c-accent-doux` | `#ebdfc0` | badge, surlignage |
| `--c-focus` | `#1f4f9a` | anneau de focus |
| **Typographie** | | |
| `--f-titre` | `"Libre Caslon Display", "Big Caslon", Georgia, serif` | titres |
| `--f-texte` | `"Libre Franklin", system-ui, sans-serif` | texte courant |
| `--f-mono` | `"IBM Plex Mono", ui-monospace, monospace` | légendes, code |
| `--t-xs` | `0.75rem` | mentions |
| `--t-s` | `0.875rem` | légendes, boutons |
| `--t-m` | `1rem` | texte courant |
| `--t-l` | `clamp(1.125rem, 1rem + 0.4vw, 1.3rem)` | chapô |
| `--t-xl` | `clamp(1.5rem, 1.25rem + 1vw, 2.05rem)` | intertitre |
| `--t-2xl` | `clamp(2.05rem, 1.55rem + 2.1vw, 3.3rem)` | titre de section |
| `--t-3xl` | `clamp(2.8rem, 1.9rem + 3.8vw, 5.2rem)` | grand titre |
| `--t-hero` | `clamp(3.4rem, 1.9rem + 7vw, 9rem)` | titre d'accueil |
| `--lh-serre` | `1.04` | interlignage des titres |
| `--lh-texte` | `1.6` | interlignage du texte |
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
| `--r-m` | `3px` | rayon des boutons et champs |
| `--r-l` | `6px` | rayon des cartes |
| `--ombre-s` | `0 1px 2px rgb(20 35 63 / 0.09)` | ombre d'un champ |
| `--ombre-m` | `0 8px 26px -10px rgb(20 35 63 / 0.22)` | ombre d'une carte posée |
| `--largeur-max` | `1280px` | largeur du contenu |
| `--gouttiere` | `clamp(16px, 4vw, 56px)` | marge latérale |
| **Mouvement** | | |
| `--ease-sortie` | `cubic-bezier(0.16, 1, 0.3, 1)` | entrées |
| `--ease-entree` | `cubic-bezier(0.55, 0, 0.8, 0.1)` | sorties |
| `--ease-entree-sortie` | `cubic-bezier(0.6, 0, 0.15, 1)` | déplacements |
| `--ease-ressort` | `linear(0, 0.008 1.3%, 0.031 2.7%, …)` | rebond léger |
| `--d-rapide` | `160ms` | survol, focus |
| `--d-moyen` | `300ms` | menus, onglets |
| `--d-lent` | `560ms` | panneaux, entrées |
| `--d-tres-lent` | `960ms` | entrées de section |

### Contrastes calculés

Rapports WCAG 2 calculés sur les valeurs ci-dessus (la planche `demo.html` les recalcule en direct).

| Paire | Rapport | Verdict |
|---|---|---|
| `--c-texte` sur `--c-fond` | 13,79:1 | AAA |
| `--c-texte-doux` sur `--c-fond` | 6,60:1 | AA |
| `--c-texte-doux` sur `--c-surface` | 5,96:1 | AA |
| `--c-texte-doux` sur `--c-surface-2` | 5,31:1 | AA |
| `--c-accent-texte` sur `--c-accent` | 4,88:1 | AA |
| `--c-texte` sur `--c-accent-doux` | 11,81:1 | AAA |
| `--c-accent` en texte sur `--c-fond` | 2,83:1 | aplat seulement, pas en texte |
| `--c-focus` sur `--c-fond` | 7,00:1 | conforme (3:1 requis pour un élément graphique) |

Le laiton donne 2,83:1 sur le fond clair : il se pose en aplat avec du texte marine dessus (4,88:1), ou en filet et en soulignement, jamais en couleur de texte. Dans la variante sombre il devient lisible en texte (7,09:1).

`--c-trait` n'est pas une couleur de texte : c'est un filet décoratif, à doubler d'un autre indice (fond, étiquette) quand une bordure porte seule une information, par exemple le contour d'un champ.

## Variantes

- **Variante sombre** : `data-theme="sombre"` sur `<html>` bascule toute la page, sur une `<section>` seulement ce bloc (donnez-lui alors `background: var(--c-fond); color: var(--c-texte);`). Seules les couleurs et les ombres changent. Contrastes de la variante :

| Paire | Rapport | Verdict |
|---|---|---|
| `--c-texte` sur `--c-fond` | 14,22:1 | AAA |
| `--c-texte-doux` sur `--c-fond` | 7,45:1 | AAA |
| `--c-texte-doux` sur `--c-surface` | 6,51:1 | AA |
| `--c-texte-doux` sur `--c-surface-2` | 5,53:1 | AA |
| `--c-accent-texte` sur `--c-accent` | 7,09:1 | AAA |
| `--c-texte` sur `--c-accent-doux` | 10,34:1 | AAA |
| `--c-accent` en texte sur `--c-fond` | 7,09:1 | AA, utilisable en texte |
| `--c-focus` sur `--c-fond` | 7,96:1 | conforme (3:1 requis pour un élément graphique) |

- **Changer l'accent** : remplacez `--c-accent`, `--c-accent-texte` et `--c-accent-doux` ensemble, puis rouvrez `demo.html` : le nuancier recalcule les rapports de contraste.
- **Graisse des titres** : le contrat n'a pas de variable de graisse. La planche compose les titres en 400, c'est la valeur conseillée pour Libre Caslon Display.

## Accessibilité et mouvement réduit

Texte principal, texte doux et texte sur accent passent tous AA (4,5:1) sur leurs fonds, voir le tableau. Mouvement net au départ et long à l'arrivée, durées proches du contrat (160, 300, 560, 960 ms), ressort qui dépasse de 9,5 %. Le thème ne déclenche aucune animation par lui-même : chaque pièce qui lit `--ease-*` et `--d-*` gère son propre repli `prefers-reduced-motion`. Dans la planche, avec « réduire les animations » activé, les pastilles changent de place sans transition et une note le signale.

`--ease-ressort` est une fonction `linear()` (Chrome 113, Firefox 112, Safari 17.2). Un navigateur plus ancien ignore la déclaration qui l'utilise : prévoyez une ligne de repli avant, par exemple `transition-timing-function: var(--ease-sortie);` puis la ligne avec le ressort.

## Performance

Le fichier pèse 2,8 ko et ne contient que des déclarations de variables. Le seul coût réel est celui des polices : `@import` bloque le rendu le temps d'aller chercher la feuille Google Fonts. En production, remplacez-le par deux `<link rel="preconnect">` et un `<link rel="stylesheet">` dans le `<head>`, ou hébergez les fichiers vous-même (obligatoire si le client ne veut aucun appel à Google, question de RGPD), et ne gardez que les graisses réellement utilisées.

## Avec React / Next.js

Importez le fichier une fois, dans le layout racine, après avoir supprimé sa ligne `@import` : `next/font` héberge les polices et évite l'appel à Google.

```jsx
// app/layout.jsx
import { Libre_Caslon_Display, Libre_Franklin } from "next/font/google";
import "./tokens.css";

const a = Libre_Caslon_Display({ subsets: ["latin"], weight: "400", variable: "--police-titre" });
const b = Libre_Franklin({ subsets: ["latin"], variable: "--police-texte" });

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
  --f-titre: var(--police-titre), "Big Caslon", Georgia, serif;
  --f-texte: var(--police-texte), system-ui, sans-serif;
}
```

Avec Tailwind, `tokens.json` se lit dans la configuration : `const t = require("./tokens.json").tokens;` puis `colors: { fond: t["c-fond"], texte: t["c-texte"], accent: t["c-accent"] }`.
