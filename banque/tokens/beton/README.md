# Thème Béton

## Ce que ça fait

Thème brutaliste éditorial : gris béton en fond, noir de coffrage pour le texte et les filets, un seul accent orange signalisation. Une grotesque (Schibsted Grotesk) pour les titres comme pour le texte, une mono (IBM Plex Mono) pour les légendes et les numéros, tous les rayons à zéro. Les courbes, les durées, les rayons et les ombres sont réglés pour aller avec.

## Quand s'en servir / quand l'éviter

- Oui : portfolio, studio d'architecture ou de design, revue en ligne, page d'événement, tout site qui assume une grille visible.
- Non : commerce de bouche, bien-être, client qui attend de la douceur. Les filets noirs (`--c-trait` vaut le noir du texte) durcissent toute pièce qui dessine beaucoup de bordures.

Deux choix sortent de l'ordinaire et sont assumés. `--c-trait` est noir, pas gris : les séparateurs deviennent des filets francs. Les ombres ne sont pas floues : `--ombre-s` et `--ombre-m` sont des filets décalés vers le bas, à plat, sans le gros décalage en biais du néo-brutalisme de gabarit. `--c-focus` est noir lui aussi : gardez un `outline-offset` d'au moins 3 px pour que l'anneau se détache d'un bouton noir.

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
  font-weight: 800;
  line-height: var(--lh-serre);
  letter-spacing: var(--ls-titre);
}
:focus-visible { outline: 2px solid var(--c-focus); outline-offset: 3px; }
```

Polices : Schibsted Grotesk pour les titres et le texte, IBM Plex Mono pour les légendes et le code. Elles arrivent par la ligne `@import` en tête du fichier. `tokens.json` reprend les mêmes valeurs à plat, pour Figma (plugin de variables) ou pour `theme.extend` de Tailwind.

## Réglages

Toutes les variables du contrat sont définies sur `:root`. Modifiez la valeur dans `tokens.css`, les pièces suivent.

| Variable | Valeur | Rôle |
|---|---|---|
| **Couleurs** | | |
| `--c-fond` | `#d9d8d3` | fond de page |
| `--c-surface` | `#cdccc6` | carte, panneau, champ |
| `--c-surface-2` | `#bfbeb7` | relief, survol |
| `--c-texte` | `#141413` | texte principal |
| `--c-texte-doux` | `#4a4a46` | texte secondaire, légendes |
| `--c-trait` | `#141413` | bordures, séparateurs |
| `--c-accent` | `#f25c05` | l'unique accent |
| `--c-accent-texte` | `#141413` | texte posé sur l'accent |
| `--c-accent-doux` | `#e9c3a4` | badge, surlignage |
| `--c-focus` | `#141413` | anneau de focus |
| **Typographie** | | |
| `--f-titre` | `"Schibsted Grotesk", "Helvetica Neue", sans-serif` | titres |
| `--f-texte` | `"Schibsted Grotesk", "Helvetica Neue", sans-serif` | texte courant |
| `--f-mono` | `"IBM Plex Mono", ui-monospace, monospace` | légendes, code |
| `--t-xs` | `0.75rem` | mentions |
| `--t-s` | `0.8125rem` | légendes, boutons |
| `--t-m` | `1rem` | texte courant |
| `--t-l` | `clamp(1.125rem, 1rem + 0.45vw, 1.35rem)` | chapô |
| `--t-xl` | `clamp(1.5rem, 1.2rem + 1.2vw, 2.2rem)` | intertitre |
| `--t-2xl` | `clamp(2.1rem, 1.4rem + 2.8vw, 3.8rem)` | titre de section |
| `--t-3xl` | `clamp(3rem, 1.6rem + 5.4vw, 6.6rem)` | grand titre |
| `--t-hero` | `clamp(3.6rem, 1.2rem + 10vw, 12rem)` | titre d'accueil |
| `--lh-serre` | `0.92` | interlignage des titres |
| `--lh-texte` | `1.45` | interlignage du texte |
| `--ls-titre` | `-0.04em` | approche des titres |
| **Espace et forme** | | |
| `--e-1` | `4px` | espacement |
| `--e-2` | `8px` | espacement |
| `--e-3` | `12px` | espacement |
| `--e-4` | `16px` | espacement |
| `--e-5` | `24px` | espacement |
| `--e-6` | `40px` | espacement |
| `--e-7` | `64px` | espacement |
| `--e-8` | `96px` | espacement |
| `--e-9` | `160px` | espacement |
| `--r-s` | `0px` | rayon des badges |
| `--r-m` | `0px` | rayon des boutons et champs |
| `--r-l` | `0px` | rayon des cartes |
| `--ombre-s` | `0 1px 0 rgb(20 20 19 / 0.3)` | ombre d'un champ |
| `--ombre-m` | `0 3px 0 rgb(20 20 19 / 0.9)` | ombre d'une carte posée |
| `--largeur-max` | `1440px` | largeur du contenu |
| `--gouttiere` | `clamp(12px, 3vw, 32px)` | marge latérale |
| **Mouvement** | | |
| `--ease-sortie` | `cubic-bezier(0.2, 0, 0, 1)` | entrées |
| `--ease-entree` | `cubic-bezier(0.9, 0, 1, 0.4)` | sorties |
| `--ease-entree-sortie` | `cubic-bezier(0.85, 0, 0.15, 1)` | déplacements |
| `--ease-ressort` | `linear(0, 0.005 1.3%, 0.023 2.8%, …)` | rebond léger |
| `--d-rapide` | `100ms` | survol, focus |
| `--d-moyen` | `180ms` | menus, onglets |
| `--d-lent` | `320ms` | panneaux, entrées |
| `--d-tres-lent` | `560ms` | entrées de section |

### Contrastes calculés

Rapports WCAG 2 calculés sur les valeurs ci-dessus (la planche `demo.html` les recalcule en direct).

| Paire | Rapport | Verdict |
|---|---|---|
| `--c-texte` sur `--c-fond` | 12,92:1 | AAA |
| `--c-texte-doux` sur `--c-fond` | 6,24:1 | AA |
| `--c-texte-doux` sur `--c-surface` | 5,53:1 | AA |
| `--c-texte-doux` sur `--c-surface-2` | 4,77:1 | AA |
| `--c-accent-texte` sur `--c-accent` | 5,54:1 | AA |
| `--c-texte` sur `--c-accent-doux` | 11,24:1 | AAA |
| `--c-accent` en texte sur `--c-fond` | 2,33:1 | aplat seulement, pas en texte |
| `--c-focus` sur `--c-fond` | 12,92:1 | conforme (3:1 requis pour un élément graphique) |

L'orange donne 2,33:1 sur le gris : il se pose en aplat avec du texte noir dessus (5,54:1), jamais en couleur de texte.

`--c-trait` n'est pas une couleur de texte : ici il vaut le noir du texte, les bordures sont des filets francs.

## Variantes

- Pas de variante sombre fournie. Pour une section sombre, inversez localement : `--c-fond: #141413`, `--c-texte: #d9d8d3`, puis recalculez le contraste de `--c-texte-doux` (la planche le fait pour vous si vous modifiez `tokens.css`).
- **Changer l'accent** : remplacez `--c-accent`, `--c-accent-texte` et `--c-accent-doux` ensemble, puis rouvrez `demo.html` : le nuancier recalcule les rapports de contraste.
- **Graisse des titres** : le contrat n'a pas de variable de graisse. La planche compose les titres en 800, c'est la valeur conseillée pour Schibsted Grotesk.

## Accessibilité et mouvement réduit

Texte principal, texte doux et texte sur accent passent tous AA (4,5:1) sur leurs fonds, voir le tableau. Mouvement sec : départ immédiat, durées raccourcies (100, 180, 320, 560 ms, en dessous des repères du contrat, c'est voulu), ressort qui ne dépasse que de 0,6 %. Le thème ne déclenche aucune animation par lui-même : chaque pièce qui lit `--ease-*` et `--d-*` gère son propre repli `prefers-reduced-motion`. Dans la planche, avec « réduire les animations » activé, les pastilles changent de place sans transition et une note le signale.

`--ease-ressort` est une fonction `linear()` (Chrome 113, Firefox 112, Safari 17.2). Un navigateur plus ancien ignore la déclaration qui l'utilise : prévoyez une ligne de repli avant, par exemple `transition-timing-function: var(--ease-sortie);` puis la ligne avec le ressort.

## Performance

Le fichier pèse 2,2 ko et ne contient que des déclarations de variables. Le seul coût réel est celui des polices : `@import` bloque le rendu le temps d'aller chercher la feuille Google Fonts. En production, remplacez-le par deux `<link rel="preconnect">` et un `<link rel="stylesheet">` dans le `<head>`, ou hébergez les fichiers vous-même (obligatoire si le client ne veut aucun appel à Google, question de RGPD), et ne gardez que les graisses réellement utilisées.

## Avec React / Next.js

Importez le fichier une fois, dans le layout racine, après avoir supprimé sa ligne `@import` : `next/font` héberge les polices et évite l'appel à Google.

```jsx
// app/layout.jsx
import { Schibsted_Grotesk, IBM_Plex_Mono } from "next/font/google";
import "./tokens.css";

const a = Schibsted_Grotesk({ subsets: ["latin"], variable: "--police-grotesque" });
const b = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--police-mono" });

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
  --f-titre: var(--police-grotesque), "Helvetica Neue", sans-serif;
  --f-texte: var(--police-grotesque), "Helvetica Neue", sans-serif;
  --f-mono: var(--police-mono), ui-monospace, monospace;
}
```

Avec Tailwind, `tokens.json` se lit dans la configuration : `const t = require("./tokens.json").tokens;` puis `colors: { fond: t["c-fond"], texte: t["c-texte"], accent: t["c-accent"] }`.
