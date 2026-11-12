# Thème Nuit cuivre

## Ce que ça fait

Thème sombre et chaud : anthracite brun en fond (ni noir pur, ni violet), texte ivoire, un seul accent cuivre. Archivo donne des titres denses et mécaniques, Albert Sans un texte net sur fond sombre. Les courbes, les durées, les rayons et les ombres sont réglés pour aller avec.

## Quand s'en servir / quand l'éviter

- Oui : atelier de detailing, préparateur automobile, carrossier, horloger, offre haut de gamme qui se présente de nuit.
- Non : site à lire longuement (un fond sombre fatigue sur de longs textes), commerce de bouche, public âgé, pages imprimées par les clients.

Le thème déclare `color-scheme: dark` sur `:root` pour que les champs natifs et les barres de défilement suivent. Les ombres sont plus opaques que dans un thème clair : sur fond sombre, une ombre légère ne se voit pas.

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
  font-weight: 600;
  line-height: var(--lh-serre);
  letter-spacing: var(--ls-titre);
}
:focus-visible { outline: 2px solid var(--c-focus); outline-offset: 3px; }
```

Polices : Archivo pour les titres, Albert Sans pour le texte, IBM Plex Mono pour les légendes et le code. Elles arrivent par la ligne `@import` en tête du fichier. `tokens.json` reprend les mêmes valeurs à plat, pour Figma (plugin de variables) ou pour `theme.extend` de Tailwind.

## Réglages

Toutes les variables du contrat sont définies sur `:root`. Modifiez la valeur dans `tokens.css`, les pièces suivent.

| Variable | Valeur | Rôle |
|---|---|---|
| **Couleurs** | | |
| `--c-fond` | `#1c1815` | fond de page |
| `--c-surface` | `#26211d` | carte, panneau, champ |
| `--c-surface-2` | `#312a25` | relief, survol |
| `--c-texte` | `#ece4d8` | texte principal |
| `--c-texte-doux` | `#a89c8d` | texte secondaire, légendes |
| `--c-trait` | `#3d342d` | bordures, séparateurs |
| `--c-accent` | `#c77f4f` | l'unique accent |
| `--c-accent-texte` | `#1c1410` | texte posé sur l'accent |
| `--c-accent-doux` | `#3d2a1e` | badge, surlignage |
| `--c-focus` | `#f0c9a0` | anneau de focus |
| **Typographie** | | |
| `--f-titre` | `"Archivo", "Arial Narrow", sans-serif` | titres |
| `--f-texte` | `"Albert Sans", system-ui, sans-serif` | texte courant |
| `--f-mono` | `"IBM Plex Mono", ui-monospace, monospace` | légendes, code |
| `--t-xs` | `0.75rem` | mentions |
| `--t-s` | `0.875rem` | légendes, boutons |
| `--t-m` | `1rem` | texte courant |
| `--t-l` | `clamp(1.125rem, 1rem + 0.4vw, 1.3rem)` | chapô |
| `--t-xl` | `clamp(1.4rem, 1.2rem + 0.9vw, 1.9rem)` | intertitre |
| `--t-2xl` | `clamp(1.9rem, 1.45rem + 2vw, 3.1rem)` | titre de section |
| `--t-3xl` | `clamp(2.6rem, 1.8rem + 3.6vw, 5rem)` | grand titre |
| `--t-hero` | `clamp(3.2rem, 1.8rem + 7vw, 9rem)` | titre d'accueil |
| `--lh-serre` | `1` | interlignage des titres |
| `--lh-texte` | `1.6` | interlignage du texte |
| `--ls-titre` | `-0.025em` | approche des titres |
| **Espace et forme** | | |
| `--e-1` | `4px` | espacement |
| `--e-2` | `8px` | espacement |
| `--e-3` | `12px` | espacement |
| `--e-4` | `16px` | espacement |
| `--e-5` | `24px` | espacement |
| `--e-6` | `40px` | espacement |
| `--e-7` | `72px` | espacement |
| `--e-8` | `112px` | espacement |
| `--e-9` | `176px` | espacement |
| `--r-s` | `2px` | rayon des badges |
| `--r-m` | `4px` | rayon des boutons et champs |
| `--r-l` | `8px` | rayon des cartes |
| `--ombre-s` | `0 1px 2px rgb(10 7 5 / 0.45)` | ombre d'un champ |
| `--ombre-m` | `0 12px 32px -12px rgb(10 7 5 / 0.7)` | ombre d'une carte posée |
| `--largeur-max` | `1320px` | largeur du contenu |
| `--gouttiere` | `clamp(16px, 4vw, 56px)` | marge latérale |
| **Mouvement** | | |
| `--ease-sortie` | `cubic-bezier(0.19, 1, 0.22, 1)` | entrées |
| `--ease-entree` | `cubic-bezier(0.6, 0, 0.9, 0.2)` | sorties |
| `--ease-entree-sortie` | `cubic-bezier(0.7, 0, 0.2, 1)` | déplacements |
| `--ease-ressort` | `linear(0, 0.007 1.3%, 0.027 2.7%, …)` | rebond léger |
| `--d-rapide` | `180ms` | survol, focus |
| `--d-moyen` | `320ms` | menus, onglets |
| `--d-lent` | `620ms` | panneaux, entrées |
| `--d-tres-lent` | `1100ms` | entrées de section |

### Contrastes calculés

Rapports WCAG 2 calculés sur les valeurs ci-dessus (la planche `demo.html` les recalcule en direct).

| Paire | Rapport | Verdict |
|---|---|---|
| `--c-texte` sur `--c-fond` | 13,99:1 | AAA |
| `--c-texte-doux` sur `--c-fond` | 6,55:1 | AA |
| `--c-texte-doux` sur `--c-surface` | 5,92:1 | AA |
| `--c-texte-doux` sur `--c-surface-2` | 5,24:1 | AA |
| `--c-accent-texte` sur `--c-accent` | 5,68:1 | AA |
| `--c-texte` sur `--c-accent-doux` | 10,76:1 | AAA |
| `--c-accent` en texte sur `--c-fond` | 5,52:1 | AA, utilisable en texte |
| `--c-focus` sur `--c-fond` | 11,39:1 | conforme (3:1 requis pour un élément graphique) |

Le cuivre donne 5,52:1 sur le fond : il peut servir de couleur de texte pour un lien ou un chiffre, et d'aplat avec `--c-accent-texte` dessus.

`--c-trait` n'est pas une couleur de texte : c'est un filet décoratif, à doubler d'un autre indice (fond, étiquette) quand une bordure porte seule une information, par exemple le contour d'un champ.

## Variantes

- Pas de variante claire : le thème est sombre d'origine. Pour une section claire dans la même page, posez-y un autre thème de la banque par ses variables de couleur plutôt que d'inverser celui-ci.
- **Changer l'accent** : remplacez `--c-accent`, `--c-accent-texte` et `--c-accent-doux` ensemble, puis rouvrez `demo.html` : le nuancier recalcule les rapports de contraste.
- **Graisse des titres** : le contrat n'a pas de variable de graisse. La planche compose les titres en 600, c'est la valeur conseillée pour Archivo.

## Accessibilité et mouvement réduit

Texte principal, texte doux et texte sur accent passent tous AA (4,5:1) sur leurs fonds, voir le tableau. Mouvement feutré : longue décélération de type expo, durées allongées (180, 320, 620, 1100 ms), ressort presque sans dépassement (4,6 %). Le thème ne déclenche aucune animation par lui-même : chaque pièce qui lit `--ease-*` et `--d-*` gère son propre repli `prefers-reduced-motion`. Dans la planche, avec « réduire les animations » activé, les pastilles changent de place sans transition et une note le signale.

`--ease-ressort` est une fonction `linear()` (Chrome 113, Firefox 112, Safari 17.2). Un navigateur plus ancien ignore la déclaration qui l'utilise : prévoyez une ligne de repli avant, par exemple `transition-timing-function: var(--ease-sortie);` puis la ligne avec le ressort.

## Performance

Le fichier pèse 2,2 ko et ne contient que des déclarations de variables. Le seul coût réel est celui des polices : `@import` bloque le rendu le temps d'aller chercher la feuille Google Fonts. En production, remplacez-le par deux `<link rel="preconnect">` et un `<link rel="stylesheet">` dans le `<head>`, ou hébergez les fichiers vous-même (obligatoire si le client ne veut aucun appel à Google, question de RGPD), et ne gardez que les graisses réellement utilisées.

## Avec React / Next.js

Importez le fichier une fois, dans le layout racine, après avoir supprimé sa ligne `@import` : `next/font` héberge les polices et évite l'appel à Google.

```jsx
// app/layout.jsx
import { Archivo, Albert_Sans } from "next/font/google";
import "./tokens.css";

const a = Archivo({ subsets: ["latin"], variable: "--police-titre" });
const b = Albert_Sans({ subsets: ["latin"], variable: "--police-texte" });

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
  --f-titre: var(--police-titre), "Arial Narrow", sans-serif;
  --f-texte: var(--police-texte), system-ui, sans-serif;
}
```

Avec Tailwind, `tokens.json` se lit dans la configuration : `const t = require("./tokens.json").tokens;` puis `colors: { fond: t["c-fond"], texte: t["c-texte"], accent: t["c-accent"] }`.
